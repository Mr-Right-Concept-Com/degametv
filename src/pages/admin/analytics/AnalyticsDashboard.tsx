import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { AdminAnalyticsOverviewSchema, type AdminAnalyticsOverview, type AnalyticsRange } from "@/lib/api-schemas/admin-analytics";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Activity, AlertTriangle, Clock3, Download, Loader2, RefreshCw, ShieldCheck, Ticket, Users, Video } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
const rangeOptions: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "24h", label: "Last 24 hours" }, { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" }, { value: "90d", label: "Last 90 days" },
];
function formatNumber(value: number): string { return new Intl.NumberFormat().format(value); }
function formatMinutes(value: number | null): string { return value === null ? "No session data" : `${value.toFixed(1)} min`; }
function MetricCard({ label, value, description, icon: Icon }: {
  label: string; value: string; description: string; icon: typeof Activity;
}) {
  return <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
    <CardTitle className="text-sm font-medium">{label}</CardTitle><Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
  </CardHeader><CardContent><div className="text-2xl font-bold">{value}</div><p className="mt-1 text-xs text-muted-foreground">{description}</p></CardContent></Card>;
}
export default function AnalyticsDashboard() {
  usePageTitle("Admin: Platform analytics");
  const [range, setRange] = useState<AnalyticsRange>("7d");
  const [data, setData] = useState<AdminAnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const { data: response, error: invokeError } = await supabase.functions.invoke("admin-analytics-overview", { body: { range } });
    if (invokeError) { setError(invokeError.message || "Analytics could not be loaded."); setLoading(false); return; }
    const parsed = AdminAnalyticsOverviewSchema.safeParse(response);
    if (!parsed.success) { setError("The analytics service returned data outside its published contract."); setLoading(false); return; }
    setData(parsed.data); setLoading(false);
  }, [range]);
  useEffect(() => { void load(); }, [load]);
  const exportData = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `degame-analytics-${range}.json`;
    anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const contentChart = (data?.contentPerformance ?? []).slice(0, 10).map((row) => ({ ...row, title: row.title ?? "Untitled screening" }));
  return <AdminLayout title="Platform analytics" description="Verified platform activity and playback integrity signals from canonical records.">
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Select value={range} onValueChange={(value) => setRange(value as AnalyticsRange)}>
            <SelectTrigger className="w-44" aria-label="Analytics time range"><SelectValue /></SelectTrigger>
            <SelectContent>{rangeOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Refresh
          </Button>
        </div>
        <Button type="button" variant="outline" onClick={exportData} disabled={!data}><Download className="mr-2 h-4 w-4" />Export aggregated data</Button>
      </div>
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
        <span className="text-destructive">{error}</span><Button type="button" size="sm" variant="outline" onClick={() => void load()}>Retry</Button>
      </div>}
      {data?.truncated && <div role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
        The session detail sample reached its safety cap. Exact ticket and account counts remain complete; session breakdowns may be partial.
      </div>}
      {!data && loading && <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground" role="status"><Loader2 className="h-4 w-4 animate-spin" />Loading verified analytics…</div>}
      {data && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Playback starts" value={formatNumber(data.summary.playbackStarts)} description="Observed playback sessions in the selected window" icon={Activity} />
          <MetricCard label="Unique viewers" value={formatNumber(data.summary.uniqueViewers)} description="Distinct authenticated viewer accounts" icon={Users} />
          <MetricCard label="Paid screening tickets" value={formatNumber(data.summary.paidScreeningTickets)} description="Completed screening ticket purchases" icon={Ticket} />
          <MetricCard label="New accounts" value={formatNumber(data.summary.newAccounts)} description="Profiles created in the selected window" icon={Users} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Live passes issued" value={formatNumber(data.summary.livePassesIssued)} description="Non-revoked live passes created in the selected window" icon={Video} />
          <MetricCard label="Active sessions" value={formatNumber(data.summary.activeSessions)} description="Unrevoked sessions within their validity window" icon={Activity} />
          <MetricCard label="Mean observed session" value={formatMinutes(data.summary.meanSessionMinutes)} description="Started-to-last-heartbeat duration, capped by expiry" icon={Clock3} />
        </div>
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="flex h-auto flex-wrap"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="content">Content performance</TabsTrigger><TabsTrigger value="integrity">Playback integrity</TabsTrigger><TabsTrigger value="ai">AI insights</TabsTrigger></TabsList>
          <TabsContent value="overview"><Card><CardHeader><CardTitle>Platform activity</CardTitle><CardDescription>Aggregated counts from profiles, ticket records and playback sessions. No synthetic series are displayed.</CardDescription></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div><p className="text-sm text-muted-foreground">Window start</p><p className="font-medium">{new Date(data.windowStart).toLocaleString()}</p></div>
              <div><p className="text-sm text-muted-foreground">Last refreshed</p><p className="font-medium">{new Date(data.generatedAt).toLocaleString()}</p></div>
              <div><p className="text-sm text-muted-foreground">Integrity signals</p><p className="font-medium">{formatNumber(data.playbackIntegrity.flaggedTickets + data.playbackIntegrity.flaggedScreenings)} flagged records for review</p></div>
            </CardContent></Card></TabsContent>
          <TabsContent value="content"><Card><CardHeader><CardTitle>Top screening performance</CardTitle><CardDescription>Playback starts and unique authenticated viewers by screening.</CardDescription></CardHeader><CardContent>
            {contentChart.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No playback sessions were recorded in this window.</p> : <div className="space-y-6">
              <div className="h-[320px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={contentChart} layout="vertical" margin={{ left: 12, right: 18 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="title" width={160} /><Tooltip /><Bar dataKey="plays" name="Playback starts" radius={[0, 4, 4, 0]} />
              </BarChart></ResponsiveContainer></div>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2 pr-4">Screening</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Plays</th><th className="py-2 pr-4">Unique viewers</th><th className="py-2">Active sessions</th></tr></thead>
                <tbody>{data.contentPerformance.map((row) => <tr key={row.screeningId} className="border-b last:border-0">
                  <td className="py-3 pr-4 font-medium">{row.title ?? "Untitled screening"}</td><td className="py-3 pr-4">{row.eventType ?? "Unclassified"}</td>
                  <td className="py-3 pr-4">{formatNumber(row.plays)}</td><td className="py-3 pr-4">{formatNumber(row.uniqueViewers)}</td><td className="py-3">{formatNumber(row.activeSessions)}</td>
                </tr>)}</tbody></table></div>
            </div>}
          </CardContent></Card></TabsContent>
          <TabsContent value="integrity"><div className="grid gap-4 sm:grid-cols-3">
            <MetricCard label="Over-limit tickets" value={formatNumber(data.playbackIntegrity.overTicketConcurrency.length)} description="Active sessions exceed a screening's per-ticket limit" icon={AlertTriangle} />
            <MetricCard label="Over-limit screenings" value={formatNumber(data.playbackIntegrity.overScreeningConcurrency.length)} description="Active sessions exceed the configured screening limit" icon={ShieldCheck} />
            <MetricCard label="Multi-country tickets" value={formatNumber(data.playbackIntegrity.multiCountry.length)} description="Concurrent active sessions observed in multiple countries" icon={Activity} />
          </div><Card className="mt-4"><CardHeader><CardTitle>Playback integrity review queue</CardTitle><CardDescription>Operational signals only. A concurrency or country signal is not, by itself, proof of misuse.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {data.playbackIntegrity.overTicketConcurrency.map((signal) => <div key={signal.ticketId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div><p className="font-medium">{signal.screeningTitle ?? "Unavailable screening"}</p><p className="text-xs text-muted-foreground">Ticket {signal.ticketId.slice(0, 8)} · {signal.activeSessions} active / {signal.allowedSessions} allowed</p></div><Badge variant="destructive">Ticket concurrency</Badge>
              </div>)}
              {data.playbackIntegrity.overScreeningConcurrency.map((signal) => <div key={signal.screeningId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div><p className="font-medium">{signal.screeningTitle ?? "Unavailable screening"}</p><p className="text-xs text-muted-foreground">{signal.activeSessions} active / {signal.allowedSessions} allowed</p></div><Badge variant="destructive">Screening concurrency</Badge>
              </div>)}
              {data.playbackIntegrity.multiCountry.map((signal) => <div key={signal.ticketId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <div><p className="font-medium">{signal.screeningTitle ?? "Unavailable screening"}</p><p className="text-xs text-muted-foreground">Ticket {signal.ticketId.slice(0, 8)} · {signal.countries.join(", ")}</p></div><Badge variant="outline">Multi-country sessions</Badge>
              </div>)}
              {data.playbackIntegrity.flaggedTickets === 0 && data.playbackIntegrity.flaggedScreenings === 0 && <div className="py-8 text-center text-sm text-muted-foreground"><ShieldCheck className="mx-auto mb-2 h-6 w-6" />No configured concurrency limits were exceeded in the selected window.</div>}
            </CardContent></Card></TabsContent>
          <TabsContent value="ai"><Card><CardHeader><CardTitle>AI insights are not enabled</CardTitle><CardDescription>No synthetic recommendations or fabricated insights are shown.</CardDescription></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground">Connect and approve an analytics insight provider through the provider registry before enabling AI-generated analysis.</p></CardContent></Card></Card></TabsContent>
        </Tabs>
      </>}
    </div>
  </AdminLayout>;
}
