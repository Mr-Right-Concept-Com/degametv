import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { invokeFn } from "@/lib/invokeFn";
import { usePageTitle } from "@/hooks/usePageTitle";
import { toast } from "sonner";
import { Link2, Radio, RefreshCw, Unlink } from "lucide-react";

type DestinationProvider = { providerKey: string; label: string; connectionMode: string };
type DestinationConnection = {
  id: string; provider_key: string; external_account_id: string; external_account_name: string | null;
  granted_scopes: string[]; token_expires_at: string | null; connection_status: string; connected_at: string;
};
type Catalog = { providers: DestinationProvider[]; connections: DestinationConnection[] };

export default function LiveDestinations() {
  usePageTitle("Live Destinations — Studio");
  const [catalog, setCatalog] = useState<Catalog>({ providers: [], connections: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    const result = await invokeFn<Catalog>("live-destination-oauth", { action: "catalog" });
    if (result.ok && result.data) setCatalog(result.data);
    else toast.error(result.error ?? "Live destination catalogue unavailable.");
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const connect = async (providerKey: string) => {
    setBusy(providerKey);
    const result = await invokeFn<{ authorizationUrl: string }>("live-destination-oauth", { action: "start", providerKey });
    if (!result.ok || !result.data?.authorizationUrl) {
      toast.error(result.error ?? "Could not start the external authorization flow.");
      setBusy(null);
      return;
    }
    // Navigate only to the HTTPS authorization URL returned by our authenticated server.
    try {
      const target = new URL(result.data.authorizationUrl);
      if (target.protocol !== "https:") throw new Error("Invalid authorization URL");
      window.location.assign(target.toString());
    } catch {
      toast.error("The destination returned an invalid authorization URL.");
      setBusy(null);
    }
  };

  const disconnect = async (connection: DestinationConnection) => {
    if (!window.confirm(`Disconnect ${connection.external_account_name || connection.provider_key}? External publishing to this account will stop.`)) return;
    setBusy(connection.id);
    const result = await invokeFn<{ disconnected: boolean; warning?: string }>("live-destination-oauth", { action: "disconnect", connectionId: connection.id });
    if (!result.ok) toast.error(result.error ?? "Could not disconnect destination.");
    else { if (result.data?.warning) toast.warning(result.data.warning); else toast.success("Destination disconnected and credentials retired."); await load(); }
    setBusy(null);
  };

  const connectedByProvider = new Set(catalog.connections.filter(row => row.connection_status === "connected").map(row => row.provider_key));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-semibold">Live destinations</h2><p className="text-sm text-muted-foreground">Connect external channels for distribution from your DeGame live session.</p></div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
      </div>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Radio className="h-5 w-5" />Available platforms</CardTitle><CardDescription>Only platforms configured and enabled by DeGame administrators appear here. Your DeGame login remains separate from external accounts.</CardDescription></CardHeader>
        <CardContent>
          {loading ? <p className="py-6 text-sm text-muted-foreground">Loading configured destinations…</p>
            : catalog.providers.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">No external destination providers are configured yet. Ask an administrator to add the platform's OAuth application and verified API contract in Provider Vault.</p>
            : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {catalog.providers.map(provider => <div key={provider.providerKey} className="flex flex-col justify-between gap-4 rounded-xl border p-4">
                <div className="space-y-2"><div className="flex items-center justify-between gap-2"><h3 className="font-medium">{provider.label}</h3><Badge variant={connectedByProvider.has(provider.providerKey) ? "default" : "secondary"}>{connectedByProvider.has(provider.providerKey) ? "Connected" : "Not connected"}</Badge></div><p className="text-xs text-muted-foreground">{provider.connectionMode === "oauth2" ? "Secure OAuth authorization" : "Administrator-managed connection"}</p></div>
                <Button size="sm" onClick={() => void connect(provider.providerKey)} disabled={busy !== null}><Link2 className="mr-2 h-4 w-4" />{connectedByProvider.has(provider.providerKey) ? "Connect another account" : "Connect account"}</Button>
              </div>)}
            </div>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Connected accounts</CardTitle><CardDescription>Access and refresh tokens stay server-side in Vault. This page never receives them.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {catalog.connections.length === 0 ? <p className="text-sm text-muted-foreground">No external accounts connected.</p> : catalog.connections.map(connection => <div key={connection.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div className="min-w-0"><p className="font-medium">{connection.external_account_name || connection.external_account_id}</p><p className="text-xs text-muted-foreground">{connection.provider_key} · {connection.granted_scopes.join(", ") || "Scopes not reported"}</p><Badge variant={connection.connection_status === "connected" ? "default" : "secondary"} className="mt-2">{connection.connection_status}</Badge></div>
            <Button size="sm" variant="outline" disabled={busy !== null || connection.connection_status !== "connected"} onClick={() => void disconnect(connection)}><Unlink className="mr-2 h-4 w-4" />Disconnect</Button>
          </div>)}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">A connected account does not mean a stream is live. Destination creation, relay health and platform confirmation must all succeed before a simulcast is reported as active.</p>
    </div>
  );
}
