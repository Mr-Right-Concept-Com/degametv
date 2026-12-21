import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { StudioLayout } from "@/components/studio/StudioLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { SubscriptionCancelButton } from "@/features/subscriptions/SubscriptionCancelButton";

const planSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.union([z.number(), z.string()]),
  currency: z.string().nullable(),
  interval: z.string().nullable(),
  features: z.unknown().nullable(),
  is_active: z.boolean().nullable(),
  sort_order: z.number().nullable(),
});
const subscriptionSchema = z.object({
  id: z.string().uuid(),
  plan_id: z.string().uuid(),
  status: z.enum(["active", "cancelled", "expired", "paused", "trial"]),
  current_period_start: z.string(),
  current_period_end: z.string(),
  cancel_at: z.string().nullable(),
  cancelled_at: z.string().nullable(),
});
type Plan = z.infer<typeof planSchema>;
type Subscription = z.infer<typeof subscriptionSchema>;
const statusLabel: Record<Subscription["status"], string> = {
  active: "Active entitlement",
  trial: "Trial entitlement",
  cancelled: "Cancelled",
  expired: "Expired",
  paused: "Paused",
};

function formatPrice(price: number | string, currency: string | null, interval: string | null) {
  const amount = Number(price);
  const code = (currency || "").toUpperCase();
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(code)) return "Price details unavailable";
  let formatted = "";
  try { formatted = new Intl.NumberFormat(undefined, { style: "currency", currency: code }).format(amount); }
  catch { formatted = code + " " + amount.toLocaleString(); }
  return formatted + (interval ? " / " + interval : "");
}

export default function StudioMembership() {
  usePageTitle("Membership & Plans");
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [lifecycleNotice, setLifecycleNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user?.id) {
      setPlans([]);
      setSubscriptions([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [planResult, subscriptionResult] = await Promise.all([
        supabase.from("subscription_plans").select("id,name,description,price,currency,interval,features,is_active,sort_order").eq("is_active", true).order("sort_order", { ascending: true }),
        supabase.from("subscriptions").select("id,plan_id,status,current_period_start,current_period_end,cancel_at,cancelled_at").eq("user_id", user.id).order("current_period_end", { ascending: false }),
      ]);
      const parsedPlans = z.array(planSchema).safeParse(planResult.data as unknown);
      const parsedSubscriptions = z.array(subscriptionSchema).safeParse(subscriptionResult.data as unknown);
      if (planResult.error || subscriptionResult.error || !parsedPlans.success || !parsedSubscriptions.success) {
        throw new Error("Membership data could not be verified. No entitlement or payment status is being assumed.");
      }
      setPlans(parsedPlans.data);
      setSubscriptions(parsedSubscriptions.data);
    } catch (loadError) {
      setPlans([]);
      setSubscriptions([]);
      setError(loadError instanceof Error ? loadError.message : "Membership data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [user?.id, reloadKey]);

  useEffect(() => { void load(); }, [load]);

  const planById = new Map(plans.map(plan => [plan.id, plan]));
  const now = Date.now();
  const activeEntitlement = subscriptions.find(item => {
    if (item.status !== "active" && item.status !== "trial") return false;
    const periodStart = Date.parse(item.current_period_start);
    const periodEnd = Date.parse(item.current_period_end);
    return Number.isFinite(periodStart) && Number.isFinite(periodEnd) && periodStart <= now && periodEnd > now;
  });
  const activePlan = activeEntitlement ? planById.get(activeEntitlement.plan_id) : undefined;

  return (
    <StudioLayout title="Membership & Plans" description="Review available plans and the entitlement currently attached to your account.">
      <div className="mx-auto max-w-5xl space-y-6">
        {!user && <Card><CardContent className="p-5 text-sm text-muted-foreground">Sign in to view your membership and account entitlements.</CardContent></Card>}
        {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 p-4 text-sm"><p className="text-destructive">{error}</p><Button size="sm" variant="outline" onClick={() => setReloadKey(value => value + 1)}>Retry</Button></div>}
        {loading ? <div role="status" className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading membership" /></div> : !error && user && <>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" />Current entitlement</CardTitle><CardDescription>Read directly from your account subscription record. No client-side entitlement is created.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {activeEntitlement ? <>
                <div className="flex flex-wrap items-center gap-2"><Badge>{statusLabel[activeEntitlement.status]}</Badge><span className="font-semibold">{activePlan?.name || "Plan details unavailable"}</span></div>
                <p className="text-sm text-muted-foreground">Current period: {new Date(activeEntitlement.current_period_start).toLocaleDateString()} – {new Date(activeEntitlement.current_period_end).toLocaleDateString()}</p>
                {activeEntitlement.cancel_at && <p className="text-sm text-amber-600">Cancellation is scheduled for {new Date(activeEntitlement.cancel_at).toLocaleDateString()}.</p>}
                {activeEntitlement.cancelled_at && <p className="text-sm text-muted-foreground">Cancelled {new Date(activeEntitlement.cancelled_at).toLocaleDateString()}.</p>}
                {!activeEntitlement.cancel_at && <SubscriptionCancelButton client={supabase} subscriptionId={activeEntitlement.id} onCancelled={() => setReloadKey(value => value + 1)} />}
              </> : <p className="text-sm text-muted-foreground">No active or trial membership entitlement was returned for this account.</p>}
              {subscriptions.filter(item => item.status !== "active" && item.status !== "trial").map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm"><span>{planById.get(item.plan_id)?.name || "Previous plan"}</span><Badge variant="secondary">{statusLabel[item.status]}</Badge></div>)}
            </CardContent>
          </Card>

          <section aria-labelledby="available-plans-heading" className="space-y-3">
            <div><h2 id="available-plans-heading" className="text-xl font-semibold">Available plans</h2><p className="text-sm text-muted-foreground">Plan details are loaded from the active subscription catalogue.</p></div>
            {plans.length === 0 ? <p role="status" className="rounded-lg border p-4 text-sm text-muted-foreground">No active plans are currently published.</p> : <div className="grid gap-4 md:grid-cols-2">{plans.map(plan => {
              const features = Array.isArray(plan.features) ? plan.features.filter((item): item is string => typeof item === "string") : [];
              return <Card key={plan.id}><CardHeader><CardTitle>{plan.name}</CardTitle><CardDescription>{plan.description || "Plan details supplied by the platform."}</CardDescription></CardHeader><CardContent className="space-y-3"><p className="text-2xl font-bold">{formatPrice(plan.price, plan.currency, plan.interval)}</p>{features.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{features.map((feature, index) => <li key={index}>{feature}</li>)}</ul>}<Button className="w-full" variant="outline" disabled aria-disabled="true">Purchases unavailable</Button></CardContent></Card>;
            })}</div>}
          </section>

          <Card><CardHeader><CardTitle>Renewal and cancellation</CardTitle><CardDescription>Financial lifecycle actions require a verified provider-independent billing command.</CardDescription></CardHeader><CardContent className="space-y-3"><p className="text-sm text-muted-foreground">This account can display the authoritative subscription status, period and scheduled cancellation. Cancellation is available through the authenticated subscription lifecycle. New purchases and renewals remain unavailable until an approved billing provider is configured and confirmed.</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setLifecycleNotice(activeEntitlement ? "Use the cancellation control above to schedule cancellation at the end of the current period." : "There is no active subscription to cancel.")}>Review cancellation</Button><Button variant="outline" onClick={() => setLifecycleNotice("No renewal or purchase was submitted. A supported billing provider and server-side confirmation flow are not currently available.")}>Review renewal</Button><Button size="icon" variant="ghost" aria-label="Refresh membership status" onClick={() => setReloadKey(value => value + 1)}><RefreshCw className="h-4 w-4" /></Button></div>{lifecycleNotice && <p role="status" className="rounded-lg border p-3 text-sm">{lifecycleNotice}</p>}<p className="text-xs text-amber-600">Checkout is unavailable while no approved billing provider is configured. No payment, renewal, cancellation or upgrade has been attempted.</p></CardContent></Card>
        </>}
      </div>
    </StudioLayout>
  );
}
