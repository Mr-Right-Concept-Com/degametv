import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { invokeFn } from "@/lib/invokeFn";
import { usePageTitle } from "@/hooks/usePageTitle";
import { toast } from "sonner";
import { Activity, Radio, RefreshCw, Trash2, UploadCloud } from "lucide-react";

type Connection = { id: string; provider_key: string; external_account_id: string; external_account_name: string | null; connection_status: string };
type Session = { id: string; title: string; lifecycle_state: string };
type Target = { id: string; session_id: string; connection_id: string; provider_key: string; external_destination_id: string; provider_status: string | null; target_status: string; relay_id: string | null; relay_provider_key: string | null; last_verified_at: string | null };
type Catalog = { providers: Array<{ providerKey: string; label: string; connectionMode: string }>; connections: Connection[]; sessions: Session[]; targets: Target[]; relayReady: boolean };

export default function LiveDestinationTargets() {
  usePageTitle("Live Destination Setup — Studio");
  const [data, setData] = useState<Catalog>({ providers: [], connections: [], sessions: [], targets: [], relayReady: false });
  const [sessionId, setSessionId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    const result = await invokeFn<Catalog>("live-destination-oauth", { action: "catalog" });
    if (result.ok && result.data) {
      setData(result.data);
      setSessionId(current => current && result.data?.sessions.some(row => row.id === current) ? current : result.data?.sessions[0]?.id ?? "");
    } else toast.error(result.error ?? "Live destination setup unavailable.");
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const operate = async (connectionId: string, operation: "create_destination" | "destination_status" | "delete_destination") => {
    if (!sessionId) { toast.error("Create or select an active live session first."); return; }
    const key = connectionId + ":" + operation;
    setBusy(key);
    const result = await invokeFn<{ result: { status?: string; externalDestinationId?: string; message?: string } }>("live-destination-oauth", {
      action: "destination-operation", operation, connectionId, sessionId,
    });
    if (!result.ok) toast.error(result.error ?? "The platform did not confirm the destination operation.");
    else {
      const status = result.data?.result?.status;
      if (operation === "delete_destination" && status === "removed_locally") toast.warning(result.data?.result?.message ?? "Destination removed locally; platform-side resources may remain.");
      else toast.success(operation === "create_destination" ? "The platform confirmed destination provisioning." :
        operation === "delete_destination" ? "The platform confirmed destination deletion." :
        `Platform status checked${status ? ": " + status : "."}`);
      await load();
    }
    setBusy(null);
  };

  const relayOperate = async (target: Target, action: "start-relay" | "stop-relay" | "relay-status") => {
    setBusy(target.id + ":" + action);
    const result = await invokeFn<{ relay: { relayId: string; status: string; providerKey: string; targetStatus?: string } }>("live-destination-oauth", {
      action, targetId: target.id, sessionId,
      ...(action === "start-relay" ? { mode: "FULL_MIRROR" as const } : {}),
    });
    if (!result.ok) toast.error(result.error ?? "The relay provider did not confirm the operation.");
    else {
      toast.success(action === "start-relay" ? "Simulcast relay confirmed by the configured relay provider."
        : action === "stop-relay" ? "Relay stop confirmed by the configured relay provider."
        : `Relay status confirmed: ${result.data?.relay.status ?? "unknown"}`);
      await load();
    }
    setBusy(null);
  };

  const selectedSession = data.sessions.find(row => row.id === sessionId);
  const activeTargets = data.targets.filter(row => row.session_id === sessionId && row.target_status !== "ended");
  const sessionIsLive = selectedSession?.lifecycle_state === "LIVE_OPEN" || selectedSession?.lifecycle_state === "LIVE_GATED";
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-semibold">Destination setup</h2><p className="text-sm text-muted-foreground">Provision and verify platform destinations for a creator-owned live session.</p></div>
      <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
    </div>
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Radio className="h-5 w-5" />Select live session</CardTitle><CardDescription>Only active sessions owned by your signed-in creator account are listed.</CardDescription></CardHeader>
      <CardContent>
        {loading ? <p className="text-sm text-muted-foreground">Loading active sessions…</p> : data.sessions.length === 0
          ? <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">No active live session is available. Create or provision a session in Live Control Room first.</p>
          : <div className="max-w-xl space-y-2"><Select value={sessionId} onValueChange={setSessionId}><SelectTrigger><SelectValue placeholder="Choose a live session" /></SelectTrigger><SelectContent>{data.sessions.map(row => <SelectItem key={row.id} value={row.id}>{row.title} · {row.lifecycle_state}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Selected: {selectedSession?.title ?? "—"}</p></div>}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle>Connected accounts</CardTitle><CardDescription>Provisioning creates a platform-side destination resource. It does not start a relay or claim the broadcast is live.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        {data.connections.filter(row => row.connection_status === "connected").length === 0
          ? <p className="text-sm text-muted-foreground">Connect a social account in Live Destinations before provisioning it for a session.</p>
          : data.connections.filter(row => row.connection_status === "connected").map(connection => <div key={connection.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div><p className="font-medium">{connection.external_account_name || connection.external_account_id}</p><p className="text-xs text-muted-foreground">{connection.provider_key}</p></div>
            <Button size="sm" onClick={() => void operate(connection.id, "create_destination")} disabled={!sessionId || busy !== null || activeTargets.some(target => target.connection_id === connection.id)}><UploadCloud className="mr-2 h-4 w-4" />{activeTargets.some(target => target.connection_id === connection.id) ? "Provisioned" : "Provision destination"}</Button>
          </div>)}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle>Session destinations</CardTitle><CardDescription>Provider status is read from the external platform. DeGame relay state is reported separately and is not implied by provisioning.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        {activeTargets.length === 0 ? <p className="text-sm text-muted-foreground">No destination has been provisioned for this session.</p> : activeTargets.map(target => {
          const account = data.connections.find(row => row.id === target.connection_id);
          return <div key={target.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div className="min-w-0"><p className="font-medium">{account?.external_account_name || target.provider_key}</p><p className="text-xs text-muted-foreground">Platform destination: {target.external_destination_id}</p><div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{target.target_status}</Badge>{target.provider_status && <Badge variant="outline">Provider: {target.provider_status}</Badge>}</div></div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => void operate(target.connection_id, "destination_status")}><Activity className="mr-1 h-4 w-4" />Check platform</Button>
              {target.relay_id
                ? <><Button size="sm" variant="outline" disabled={busy !== null} onClick={() => void relayOperate(target, "relay-status")}><Activity className="mr-1 h-4 w-4" />Check relay</Button><Button size="sm" variant="destructive" disabled={busy !== null} onClick={() => void relayOperate(target, "stop-relay")}><Radio className="mr-1 h-4 w-4" />Stop relay</Button></>
                : <Button size="sm" disabled={busy !== null || !data.relayReady || !sessionIsLive || target.target_status !== "provisioned"} onClick={() => void relayOperate(target, "start-relay")}><Radio className="mr-1 h-4 w-4" />Start simulcast</Button>}
              <Button size="sm" variant="destructive" disabled={busy !== null || !!target.relay_id} onClick={() => void operate(target.connection_id, "delete_destination")}><Trash2 className="mr-1 h-4 w-4" />Remove</Button>
            </div>
          </div>;
        })}
      </CardContent>
    </Card>
    <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground">{data.relayReady ? "Simulcast can start only while the DeGame media source is confirmed live. The configured relay service must return a relay ID and an explicitly configured active status. Destination platform Live status is verified separately." : "No healthy live simulcast relay provider is configured. Add one under Admin → Provider Registry → Simulcast relay; DeGame will not claim simulcast is active without relay and destination confirmation."}</p>
  </div>;
}
