import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { pathToFileURL } from "node:url";
import { WebSocket, WebSocketServer } from "ws";
import { signSfuNodeAttestation } from "./attestation.js";
import { loadNativeMediaConfig, type NativeMediaConfig } from "./config.js";
import { ControlRequestVerifier } from "./control-auth.js";
import { NativeSfuRoomManager, type NativeSignalEnvelope, type RoomCloseReason, type RoomSession } from "./room-manager.js";
import { createSignalingMessageRateLimiter } from "./signaling-rate-limit.js";
import { verifyNativeMediaGrant, type NativeMediaGrantClaims } from "./tokens.js";

const MAX_CONTROL_BODY = 64 * 1024;
const MAX_SIGNAL_MESSAGE = 64 * 1024;
const MAX_PENDING_SIGNAL_MESSAGES = 128;

function sendJson(response: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
  });
  response.end(body);
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_CONTROL_BODY) throw new Error("Request body too large.");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function parseJson(body: string): Record<string, unknown> {
  if (!body) return {};
  const value = JSON.parse(body);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid JSON object.");
  return value as Record<string, unknown>;
}

function requestHeaders(request: IncomingMessage): Record<string, string | undefined> {
  return {
    "x-degame-timestamp": request.headers["x-degame-timestamp"]?.toString(),
    "x-degame-nonce": request.headers["x-degame-nonce"]?.toString(),
    "x-degame-signature": request.headers["x-degame-signature"]?.toString(),
  };
}

function safeError(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 240) : "Request failed.";
}

export function createNativeMediaServer(
  config: NativeMediaConfig,
  roomManager = new NativeSfuRoomManager({ iceServers: config.iceServers, nodeId: config.nodeId }),
): { server: Server; roomManager: NativeSfuRoomManager } {
  const verifier = new ControlRequestVerifier(config.controlSecret);
  const websocketServer = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_SIGNAL_MESSAGE,
    perMessageDeflate: false,
    handleProtocols: (protocols) => protocols.has("degame.live.v1") ? "degame.live.v1" : false,
  });

  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (request.method === "GET" && url.pathname === "/healthz") {
      sendJson(response, 200, { status: "ok", nodeId: config.nodeId, service: "degame-native-media" });
      return;
    }
    if (request.method === "GET" && url.pathname === "/readyz") {
      sendJson(response, 200, {
        status: "ready",
        nodeId: config.nodeId,
        activeRooms: roomManager.getNodeRoomCount(),
        signalingVerifier: "loaded",
        attestationSigner: "loaded",
      });
      return;
    }

    if (!url.pathname.startsWith("/v1/")) {
      sendJson(response, 404, { error: "not_found" });
      return;
    }

    let body = "";
    try {
      body = await readBody(request);
      if (!verifier.verify(body, requestHeaders(request), request.method ?? "GET", url.pathname)) {
        sendJson(response, 401, { error: "control_auth_failed" });
        return;
      }
      const payload = parseJson(body);

      if (request.method === "POST" && url.pathname === "/v1/rooms") {
        const created = roomManager.createRoom({
          session: payload.session as RoomSession,
          maxPublishers: Number(payload.maxPublishers),
          privateRoom: payload.privateRoom === true,
        });
        sendJson(response, 201, { ...created, nodeId: config.nodeId });
        return;
      }

      const closeMatch = url.pathname.match(/^\/v1\/rooms\/([^/]+)\/close$/);
      if (request.method === "POST" && closeMatch) {
        const reason = payload.reason as RoomCloseReason;
        if (!["creator_ended", "session_expired", "entitlement_revoked", "moderation"].includes(reason)) {
          sendJson(response, 400, { error: "invalid_close_reason" });
          return;
        }
        await roomManager.closeRoom({ roomId: decodeURIComponent(closeMatch[1]), reason });
        sendJson(response, 200, { closed: true, roomId: decodeURIComponent(closeMatch[1]) });
        return;
      }

      const removeParticipantMatch = url.pathname.match(/^\/v1\/rooms\/([^/]+)\/participants\/([^/]+)\/remove$/);
      if (request.method === "POST" && removeParticipantMatch) {
        const roomId = decodeURIComponent(removeParticipantMatch[1]);
        const participantId = decodeURIComponent(removeParticipantMatch[2]);
        await roomManager.removeParticipant(roomId, participantId, String(payload.reason ?? "admin_removed"));
        sendJson(response, 200, { removed: true, roomId, participantId });
        return;
      }

      const healthMatch = url.pathname.match(/^\/v1\/rooms\/([^/]+)\/health$/);
      if (request.method === "GET" && healthMatch) {
        const health = await roomManager.getRoomHealth({ roomId: decodeURIComponent(healthMatch[1]) });
        sendJson(response, 200, { ...health, nodeId: config.nodeId });
        return;
      }

      if (request.method === "POST" && url.pathname === "/v1/attestation") {
        const room = roomManager.getRoomSession(String(payload.roomId ?? ""));
        if (!room || room.sessionId !== String(payload.sessionId ?? "")) {
          sendJson(response, 409, { error: "room_session_binding_mismatch" });
          return;
        }
        const signed = signSfuNodeAttestation({
          nodeId: config.nodeId,
          roomId: room.roomId,
          sessionId: room.sessionId,
          secret: config.attestationSecret,
        });
        sendJson(response, 200, signed);
        return;
      }

      sendJson(response, 404, { error: "not_found" });
    } catch (error) {
      const message = safeError(error);
      const status = message.includes("too large") ? 413 : message.includes("already") || message.includes("unavailable") ? 409 : 400;
      sendJson(response, status, { error: "request_failed", message });
    }
  });

  server.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== "/v1/signaling") {
      socket.destroy();
      return;
    }

    const offeredProtocols = String(request.headers["sec-websocket-protocol"] ?? "")
      .split(",")
      .map((protocol) => protocol.trim())
      .filter(Boolean);
    const bearerProtocol = offeredProtocols.find((protocol) => protocol.startsWith("bearer."));
    if (!offeredProtocols.includes("degame.live.v1") || !bearerProtocol) {
      socket.write("HTTP/1.1 401 Unauthorized\\r\\nConnection: close\\r\\nContent-Length: 0\\r\\n\\r\\n");
      socket.destroy();
      return;
    }

    let claims: NativeMediaGrantClaims;
    try {
      claims = verifyNativeMediaGrant(bearerProtocol.slice("bearer.".length), config.signalingPublicKey);
      const room = roomManager.getRoomSession(claims.room_id);
      if (!room || room.sessionId !== claims.session_id) throw new Error("Signaling room is unavailable.");
    } catch {
      socket.write("HTTP/1.1 401 Unauthorized\\r\\nConnection: close\\r\\nContent-Length: 0\\r\\n\\r\\n");
      socket.destroy();
      return;
    }

    websocketServer.handleUpgrade(request, socket, head, (websocket) => {
      websocketServer.emit("connection", websocket, request, claims);
    });
  });

  websocketServer.on("connection", (socket: WebSocket, _request: IncomingMessage, claims: NativeMediaGrantClaims) => {
    const participant = { participantId: claims.sub, roomId: claims.room_id };
    const joinReady = roomManager.join(participant.roomId, claims, socket).then(
      async () => {
        if (socket.readyState !== WebSocket.OPEN) {
          await roomManager.removeParticipant(participant.roomId, participant.participantId, "socket_closed_during_join");
          return false;
        }
        return true;
      },
      () => {
        if (socket.readyState === WebSocket.OPEN) socket.close(4403, "signaling_grant_rejected");
        return false;
      },
    );
    const messageRateLimiter = createSignalingMessageRateLimiter(config.signalingRateLimit);
    let queuedMessages = 0;
    let messageQueue = Promise.resolve();

    socket.on("message", (raw) => {
      if (!messageRateLimiter.consume().allowed) {
        socket.close(4429, "signaling_rate_limited");
        return;
      }
      if (queuedMessages >= (config.maxPendingSignalMessages ?? MAX_PENDING_SIGNAL_MESSAGES)) {
        socket.close(4429, "signaling_queue_full");
        return;
      }
      queuedMessages += 1;
      messageQueue = messageQueue.then(async () => {
        try {
          if (socket.readyState !== WebSocket.OPEN || !(await joinReady)) return;
          const text = raw.toString();
          if (Buffer.byteLength(text, "utf8") > MAX_SIGNAL_MESSAGE) {
            socket.close(4400, "message_too_large");
            return;
          }
          let message: NativeSignalEnvelope;
          try {
            message = JSON.parse(text) as NativeSignalEnvelope;
          } catch {
            socket.close(4400, "invalid_json");
            return;
          }

          try {
            await roomManager.handleSignal(participant.roomId, participant.participantId, message);
          } catch (error) {
            const messageText = safeError(error);
            if (messageText.includes("expired") || messageText.includes("not active")) {
              socket.close(4401, "signaling_grant_expired");
            } else {
              socket.close(4400, "invalid_signaling_message");
            }
          }
        } finally {
          queuedMessages = Math.max(0, queuedMessages - 1);
        }
      }).catch(() => {
        socket.close(1011, "signaling_internal_error");
      });
    });

    socket.on("close", () => {
      void roomManager.removeParticipant(participant.roomId, participant.participantId);
    });
    socket.on("error", () => {
      void roomManager.removeParticipant(participant.roomId, participant.participantId, "socket_error");
    });
  });

  return { server, roomManager };
}

export async function startNativeMediaServer(config = loadNativeMediaConfig()): Promise<Server> {
  const { server } = createNativeMediaServer(config);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.port, config.host, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startNativeMediaServer()
    .then(() => {
      const nodeId = process.env.DEGAME_SFU_NODE_ID;
      process.stdout.write("DeGame Native Media node started: " + nodeId + "\n");
    })
    .catch((error) => {
      process.stderr.write("DeGame Native Media node failed to start: " + safeError(error) + "\n");
      process.exitCode = 1;
    });
}
