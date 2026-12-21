import { useEffect, useState } from "react";
import { useParams, Link } from "@/lib/routing/router-compat";
import { z } from "zod";
import { StudioLayout } from "@/components/studio/StudioLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Globe, Clock, Eye, DollarSign, ArrowLeft, Users, RefreshCw, Radio, Heart } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { usePageTitle } from "@/hooks/usePageTitle";
import type { LucideIcon } from "lucide-react";

const AnalyticsOutput = z.object({
  screening: z.object({ id: z.string().uuid(), title: z.string() }),
  stats: z.object({
    ticketsSold: z.number(),
    revenue: z.array(z.object({ currency: z.string(), amount: z.number() })),
    livePasses: z.object({
      count: z.number(),
      revenue: z.array(z.object({ currency: z.string(), gross: z.number(), platformFees: z.number(), creatorNet: z.number(), count: z.number() })),
    }),
    contributions: z.object({
      count: z.number(),
      tips: z.number(),
      gifts: z.number(),
      revenue: z.array(z.object({ currency: z.string(), gross: z.number(), platformFees: z.number(), creatorNet: z.number(), tips: z.number(), gifts: z.number() })),
    }),
    watchSessions: z.number(),
    uniqueViewers: z.number(),
    totalWatchSeconds: z.number(),
    avgWatchSeconds: z.number(),
  }),
  topCountries: z.array(z.object({ name: z.string(), count: z.number() })),
  recentTickets: z.array(z.object({
    id: z.string().uuid(),
    emailMasked: z.string(),
    createdAt: z.string(),
    location: z.string().nullable(),
    amount: z.number(),
    currency: z.string(),
  })),
});
type Analytics = z.infer<typeof AnalyticsOutput>;
type Stat = { label: string; value: string; icon: LucideIcon; sub?: string };

function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}
function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export default function StudioAnalytics() {
  const { screeningId } = useParams<{ screeningId: string }>();
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  usePageTitle(analytics?.screening.title ? `Analytics — ${analytics.screening.title}` : "Screening Analytics");

  useEffect(() => {
    let current = true;
    const load = async () => {
      if (!screeningId) {
        setLoadError("A screening ID is required.");
        setAnalytics(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError(null);
      const { data, error } = await supabase.functions.invoke("creator-analytics", {
        body: { screeningId },
      });
      if (!current) return;
      const parsed = AnalyticsOutput.safeParse(data);
      if (error || !parsed.success) {
        setAnalytics(null);
        setLoadError(error?.message || "Analytics could not be verified. Check creator access and try again.");
      } else {
        setAnalytics(parsed.data);
      }
      setLoading(false);
    };
    void load();
    return () => { current = false; };
  }, [screeningId, retry]);

  if (loading) {
    return (
      <StudioLayout>
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </StudioLayout>
    );
  }

  if (loadError || !analytics) {
    return (
      <StudioLayout>
        <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
          <h1 className="text-xl font-semibold">Analytics unavailable</h1>
          <p role="alert" className="text-sm text-muted-foreground">{loadError || "The analytics response was incomplete."}</p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" asChild><Link to="/studio/screenings"><ArrowLeft className="mr-1 h-4 w-4" /> Back to Screenings</Link></Button>
            <Button onClick={() => setRetry(value => value + 1)}><RefreshCw className="mr-1 h-4 w-4" /> Retry</Button>
          </div>
        </div>
      </StudioLayout>
    );
  }

  const revenueDisplay = analytics.stats.revenue.map(row => formatMoney(row.amount, row.currency)).join(" · ") || "—";
  const livePassRevenueDisplay = analytics.stats.livePasses.revenue.map(row => formatMoney(row.gross, row.currency)).join(" · ") || "—";
  const contributionRevenueDisplay = analytics.stats.contributions.revenue.map(row => formatMoney(row.gross, row.currency)).join(" · ") || "—";
  const stats: Stat[] = [
    { label: "Screening Tickets", value: analytics.stats.ticketsSold.toLocaleString(), icon: Users },
    { label: "Ticket Revenue", value: revenueDisplay, icon: DollarSign },
    { label: "Live Passes", value: analytics.stats.livePasses.count.toLocaleString(), icon: Radio, sub: livePassRevenueDisplay },
    { label: "Tips & Gifts", value: analytics.stats.contributions.count.toLocaleString(), icon: Heart, sub: contributionRevenueDisplay },
    { label: "Unique Viewers", value: analytics.stats.uniqueViewers.toLocaleString(), icon: Eye, sub: `${analytics.stats.watchSessions.toLocaleString()} watch sessions` },
    { label: "Avg Watch Time", value: formatDuration(analytics.stats.avgWatchSeconds), icon: Clock, sub: `${Math.round(analytics.stats.totalWatchSeconds / 60).toLocaleString()} total mins` },
  ];

  return (
    <StudioLayout>
      <div className="space-y-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="-ml-2 mb-2">
            <Link to="/studio/screenings"><ArrowLeft className="mr-1 h-4 w-4" /> Back to Screenings</Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">{analytics.screening.title}</h1>
          <p className="text-sm text-muted-foreground">Performance insights & viewer engagement. Viewer contact details are masked.</p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(stat => (
            <Card key={stat.label}>
              <CardContent className="p-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <stat.icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <p className="break-words text-2xl font-bold">{stat.value}</p>
                {stat.sub && <p className="mt-1 text-[10px] text-muted-foreground">{stat.sub}</p>}
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Live pass settlement</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {analytics.stats.livePasses.revenue.map(row => <div key={row.currency} className="rounded-lg border p-3">
              <p className="font-medium">{row.count.toLocaleString()} passes · {row.currency}</p>
              <p className="mt-1 text-sm">Gross {formatMoney(row.gross,row.currency)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Platform fees {formatMoney(row.platformFees,row.currency)} · Creator net {formatMoney(row.creatorNet,row.currency)}</p>
            </div>)}
            {analytics.stats.livePasses.revenue.length===0&&<p className="text-sm text-muted-foreground">No paid live passes yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Contribution breakdown</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-sm text-muted-foreground">Tips</p><p className="text-xl font-semibold">{analytics.stats.contributions.tips.toLocaleString()}</p></div>
            <div><p className="text-sm text-muted-foreground">Gifts</p><p className="text-xl font-semibold">{analytics.stats.contributions.gifts.toLocaleString()}</p></div>
            {analytics.stats.contributions.revenue.map(row => <div key={row.currency} className="rounded-lg border p-3 sm:col-span-2">
              <p className="font-medium">{row.currency} · Gross {formatMoney(row.gross,row.currency)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Platform fees {formatMoney(row.platformFees,row.currency)} · Creator net {formatMoney(row.creatorNet,row.currency)}</p>
            </div>)}
            {analytics.stats.contributions.revenue.length===0&&<p className="text-sm text-muted-foreground sm:col-span-2">No paid tips or gifts yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4 text-primary" /> Top Countries
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.topCountries.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No viewer data yet — analytics populate as fans start streaming.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.topCountries}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Tickets</CardTitle></CardHeader>
          <CardContent>
            <div className="max-h-96 space-y-2 overflow-y-auto">
              {analytics.recentTickets.map(ticket => (
                <div key={ticket.id} className="flex items-center justify-between gap-3 border-b border-border/50 py-2 text-sm last:border-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{ticket.emailMasked}</p>
                    <p className="text-xs text-muted-foreground">{new Date(ticket.createdAt).toLocaleString()} · {ticket.location || "—"}</p>
                  </div>
                  <p className="shrink-0 text-right font-semibold">{ticket.currency ? formatMoney(ticket.amount, ticket.currency) : ticket.amount.toLocaleString()}</p>
                </div>
              ))}
              {analytics.recentTickets.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No ticket sales yet.</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </StudioLayout>
  );
}
