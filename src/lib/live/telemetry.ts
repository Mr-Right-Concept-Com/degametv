export interface LiveTelemetrySnapshot { bitrateBps?: number; rttMs?: number; jitterMs?: number; packetLoss?: number; }
export interface LiveStatsBaseline { bytesSent: number; sampledAt: number; }
export function summarizePeerStats(stats: RTCStatsReport, previous?: LiveStatsBaseline, sampledAt = Date.now()): LiveTelemetrySnapshot {
  let bytesSent = 0; let packetsLost = 0; let packetsReceived = 0;
  let rttSeconds: number | undefined; let jitterSeconds: number | undefined;
  stats.forEach(report => {
    const row = report as RTCStats & Record<string, unknown>;
    if (row.type === "outbound-rtp" && typeof row.bytesSent === "number") bytesSent += row.bytesSent;
    if (row.type === "inbound-rtp") {
      if (typeof row.packetsLost === "number") packetsLost += Math.max(0, row.packetsLost);
      if (typeof row.packetsReceived === "number") packetsReceived += row.packetsReceived;
      if (typeof row.jitter === "number") jitterSeconds = Math.max(jitterSeconds ?? 0, row.jitter);
    }
    if (row.type === "candidate-pair" && row.state === "succeeded" && typeof row.currentRoundTripTime === "number") rttSeconds = row.currentRoundTripTime;
  });
  return {
    bitrateBps: previous && sampledAt > previous.sampledAt && bytesSent >= previous.bytesSent
      ? Math.round(((bytesSent - previous.bytesSent) * 8 * 1000) / (sampledAt - previous.sampledAt)) : undefined,
    rttMs: rttSeconds === undefined ? undefined : Math.round(rttSeconds * 1000),
    jitterMs: jitterSeconds === undefined ? undefined : Math.round(jitterSeconds * 1000),
    packetLoss: packetsLost + packetsReceived > 0 ? packetsLost / (packetsLost + packetsReceived) : undefined,
  };
}
const previousSamples = new WeakMap<RTCPeerConnection, LiveStatsBaseline>();
export async function reportLiveTelemetry(input: { sessionId: string; peerConnection: RTCPeerConnection; accessToken: string; fetcher?: typeof fetch }): Promise<LiveTelemetrySnapshot> {
  const stats = await input.peerConnection.getStats();
  const sampledAt = Date.now();
  let bytesSent = 0;
  stats.forEach(report => { const row = report as RTCStats & { bytesSent?: number }; if (row.type === "outbound-rtp" && typeof row.bytesSent === "number") bytesSent += row.bytesSent; });
  const snapshot = summarizePeerStats(stats, previousSamples.get(input.peerConnection), sampledAt);
  previousSamples.set(input.peerConnection, { bytesSent, sampledAt });
  const response = await (input.fetcher ?? fetch)("/api/live/sessions/" + encodeURIComponent(input.sessionId) + "/health", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + input.accessToken },
    body: JSON.stringify({ id: input.sessionId, ...snapshot, source: "studio" }),
  });
  if (!response.ok) throw new Error("Live telemetry could not be recorded");
  return snapshot;
}
