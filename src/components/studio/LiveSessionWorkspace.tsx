import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { reportLiveTelemetry, type LiveTelemetrySnapshot } from "@/lib/live/telemetry";
import { getLiveReadinessDecision } from "@/lib/live/readiness";

type Session = { id: string; room_id: string; lifecycle_state: string; session_mode: string };
async function authHeaders() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) throw new Error("Sign in again before using DeGame Live.");
  return { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token };
}

export function LiveSessionWorkspace({ screeningId, title, description, peerConnection }: {
  screeningId?: string; title?: string; description?: string; peerConnection?: RTCPeerConnection;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [telemetry, setTelemetry] = useState<LiveTelemetrySnapshot | null>(null);
  const [telemetryState, setTelemetryState] = useState<"idle" | "reporting" | "unavailable">("idle");
  const [sfuHealthVerified, setSfuHealthVerified] = useState(false);
  const activeSessionId = session?.id;
  const readiness = getLiveReadinessDecision({
    signalingReady: false, peerReady: false, mediaReady: false, sfuHealthVerified: false,
  });

  useEffect(() => {
    if (!activeSessionId || !peerConnection) return;
    let active = true;
    let running = false;
    const report = async () => {
      if (!active || running) return;
      running = true;
      try {
        const headers = await authHeaders();
        const snapshot = await reportLiveTelemetry({
          sessionId: activeSessionId, peerConnection, accessToken: headers.Authorization.slice("Bearer ".length),
        });
        if (active) { setTelemetry(snapshot); setTelemetryState("reporting"); }
      } catch {
        if (active) setTelemetryState("unavailable");
      } finally { running = false; }
    };
    void report();
    const timer = window.setInterval(() => void report(), 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [activeSessionId, peerConnection]);

  const create = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/live/sessions", {
        method: "POST", headers: await authHeaders(),
        body: JSON.stringify({ title: title?.trim() || "Private Studio Test", description: description?.trim() || undefined, screeningId, sessionMode: "PRIVATE_TEST" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Session creation failed");
      setSession(d); setToken(null); setTelemetry(null); setTelemetryState("idle");
      toast.success("Private test session saved.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not create private test."); }
    finally { setBusy(false); }
  };

  const testing = async () => {
    if (!session) return;
    setBusy(true);
    try {
      const r = await fetch("/api/live/sessions/" + session.id + "/transition", {
        method: "POST", headers: await authHeaders(), body: JSON.stringify({ nextState: "TESTING" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not start test lifecycle");
      setSession({ ...session, lifecycle_state: d.lifecycle_state });
      toast.success("Session moved to TESTING. No media is being broadcast.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Transition failed."); }
    finally { setBusy(false); }
  };

  const mint = async () => {
    if (!session) return;
    setBusy(true);
    try {
      const r = await fetch("/api/live/sessions/" + session.id + "/signal-token", {
        method: "POST", headers: await authHeaders(), body: JSON.stringify({ role: "publisher", ttlSeconds: 90 }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Signaling authorization failed");
      setToken(d.token);
      toast.success("Short-lived publisher authorization minted. SFU remains offline.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Token minting failed."); }
    finally { setBusy(false); }
  };

  const telemetryText = telemetry
    ? " · bitrate " + (telemetry.bitrateBps ?? "—") + " bps · RTT " + (telemetry.rttMs ?? "—") + " ms · jitter " + (telemetry.jitterMs ?? "—") + " ms · loss " + (telemetry.packetLoss === undefined ? "—" : (telemetry.packetLoss * 100).toFixed(2) + "%")
    : "";

  return <Card>
    <CardHeader>
      <CardTitle>DeGame Live session</CardTitle>
      <CardDescription>Persisted control-plane draft and private room authorization. This does not start a broadcast.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">SFU Engine: Offline</Badge>
        <Badge variant="destructive">Public LIVE: NO-GO</Badge>
        {session && <Badge>{session.lifecycle_state}</Badge>}
      </div>
      <div className="rounded-md border p-3 text-xs">
        <div className="font-semibold">Transport readiness: {readiness.state}</div>
        <p className="text-muted-foreground">Signaling, peer connection, flowing media, and verified SFU health are independent checks. A socket opening does not make a session live. SFU health: {sfuHealthVerified ? "verified" : "not verified"}.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void create()} disabled={busy}>Create Private Test Session</Button>
        <Button type="button" variant="outline" onClick={() => void testing()} disabled={!session || busy || session.lifecycle_state !== "DRAFT"}>Start Private Test</Button>
        <Button type="button" variant="outline" onClick={() => void mint()} disabled={!session || busy}>Mint 90s Publisher Token</Button>
      </div>
      {session && <p className="text-xs text-muted-foreground">Session {session.id} · Room {session.room_id} · private only.</p>}
      {session && <p className="text-xs text-muted-foreground">Telemetry: {peerConnection ? telemetryState : "waiting for a verified peer connection"}{telemetryText}</p>}
      {token && <p className="text-xs text-muted-foreground">Token minted and held in component memory only. It expires shortly and is not sent to an SFU because the WebSocket signaling service is not deployed.</p>}
    </CardContent>
  </Card>;
}
