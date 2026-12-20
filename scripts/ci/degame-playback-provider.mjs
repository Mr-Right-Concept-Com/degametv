import { createServer } from "node:http";

const token = process.env.DEGAME_CI_PLAYBACK_TOKEN;
if (!token) throw new Error("DEGAME_CI_PLAYBACK_TOKEN is required for the isolated CI provider.");

const server = createServer(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  if (request.method === "GET" && request.url === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ healthy: true }));
    return;
  }
  if (request.method !== "POST" || request.url !== "/authorize") {
    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "not_found" }));
    return;
  }
  if (request.headers.authorization !== `Bearer ${token}`) {
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "unauthorized" }));
    return;
  }

  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 32_768) {
      response.writeHead(413);
      response.end();
      return;
    }
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    response.writeHead(400, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "invalid_json" }));
    return;
  }

  const ticketId = body?.entitlement?.ticket_id;
  const expiresAt = Date.parse(body?.entitlement?.expires_at ?? "");
  const sessionId = body?.session?.session_id;
  if (typeof ticketId !== "string" || typeof sessionId !== "string" || !Number.isFinite(expiresAt)) {
    response.writeHead(422, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "invalid_entitlement" }));
    return;
  }

  const grantExpiry = Math.min(Date.now() + 30 * 60 * 1000, expiresAt);
  if (grantExpiry <= Date.now()) {
    response.writeHead(403, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "entitlement_expired" }));
    return;
  }

  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({
    authorized: true,
    playback_url: "https://example.test/ci/fixture.m3u8",
    expires_at: new Date(grantExpiry).toISOString(),
  }));
});

server.listen(3000, "0.0.0.0", () => {
  process.stdout.write("Isolated DeGame playback contract provider ready on port 3000.\n");
});
