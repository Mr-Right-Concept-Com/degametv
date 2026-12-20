import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";

const Input = z.object({ screeningId: z.string().uuid() }).strict();
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function maskEmail(value: string | null): string {
  if (!value) return "Guest";
  const [local, domain] = value.split("@");
  if (!local || !domain) return "Guest";
  const visible = local.length < 2 ? "*" : `${local[0]}***${local.slice(-1)}`;
  return `${visible}@${domain}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  if (!url || !anonKey || !serviceKey || !authorization?.startsWith("Bearer ")) {
    return json(401, { error: "Authentication required." });
  }

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const accessToken = authorization.slice("Bearer ".length);
  const { data: { user }, error: authError } = await caller.auth.getUser(accessToken);
  if (authError || !user) return json(401, { error: "Your session is invalid." });

  const input = Input.safeParse(await req.json().catch(() => null));
  if (!input.success) return json(400, { error: "A valid screening ID is required." });

  const service = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: screening, error: screeningError } = await service
    .from("screenings")
    .select("id,title,content_id")
    .eq("id", input.data.screeningId)
    .maybeSingle();
  if (screeningError) return json(500, { error: "Screening analytics could not be loaded." });
  if (!screening) return json(404, { error: "Screening not found." });

  const { data: content, error: contentError } = await service
    .from("content")
    .select("id,creator_id")
    .eq("id", screening.content_id)
    .maybeSingle();
  if (contentError) return json(500, { error: "Creator ownership could not be verified." });
  if (!content || content.creator_id !== user.id) {
    // Do not reveal whether another creator's screening exists.
    return json(404, { error: "Screening not found." });
  }

  const [ticketResult, watchResult] = await Promise.all([
    service.from("screening_tickets")
      .select("id,email,created_at,last_country,location,price,currency,payment_status,refunded_at")
      .eq("screening_id", screening.id)
      .eq("payment_status", "completed")
      .is("refunded_at", null)
      .order("created_at", { ascending: false })
      .limit(5000),
    service.from("watch_history")
      .select("user_id,session_id,watch_duration_seconds,country")
      .eq("screening_id", screening.id)
      .limit(10000),
  ]);
  if (ticketResult.error || watchResult.error) {
    return json(500, { error: "Screening analytics data could not be loaded." });
  }

  const tickets = ticketResult.data ?? [];
  const history = watchResult.data ?? [];
  const revenueByCurrency = new Map<string, number>();
  for (const ticket of tickets) {
    const currency = typeof ticket.currency === "string" ? ticket.currency.toUpperCase() : "";
    if (!/^[A-Z]{3}$/.test(currency)) continue;
    revenueByCurrency.set(currency, (revenueByCurrency.get(currency) ?? 0) + (Number(ticket.price) || 0));
  }

  const totalWatchSeconds = history.reduce(
    (total, row) => total + Math.max(0, Number(row.watch_duration_seconds) || 0),
    0,
  );
  const uniqueViewers = new Set(
    history.map((row) => row.user_id || row.session_id).filter((value): value is string => Boolean(value)),
  ).size;
  const countryCounts = new Map<string, number>();
  for (const row of history) {
    const country = (row.country || "Unknown").trim() || "Unknown";
    countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
  }

  return json(200, {
    screening: { id: screening.id, title: screening.title },
    stats: {
      ticketsSold: tickets.length,
      revenue: [...revenueByCurrency.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, amount]) => ({ currency, amount: Number(amount.toFixed(2)) })),
      watchSessions: history.length,
      uniqueViewers,
      totalWatchSeconds,
      avgWatchSeconds: history.length ? Math.round(totalWatchSeconds / history.length) : 0,
    },
    topCountries: [...countryCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    recentTickets: tickets.slice(0, 20).map((ticket) => ({
      id: ticket.id,
      emailMasked: maskEmail(ticket.email),
      createdAt: ticket.created_at,
      location: ticket.last_country || ticket.location || null,
      amount: Number(ticket.price) || 0,
      currency: typeof ticket.currency === "string" ? ticket.currency.toUpperCase() : "",
    })),
  });
});
