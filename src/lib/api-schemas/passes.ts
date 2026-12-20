import { z } from "zod/v4";

// One pass the signed-in viewer holds. Watch codes and payment references stay on the server.
export const Pass = z.object({
  id: z.uuid(),
  eventId: z.uuid().nullable(),
  eventTitle: z.string().nullable(),
  posterUrl: z.string().nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  kind: z.string(),
  status: z.enum(["active", "upcoming", "expired", "refunded", "revoked"]),
  purchasedAt: z.iso.datetime({ offset: true }),
  expiresAt: z.iso.datetime({ offset: true }).nullable(),
});

export const PassesOutput = z.object({ passes: z.array(Pass) });

export interface PassRow {
  entitlement_id: string | null;
  source_type: string | null;
  screening_id: string | null;
  ticket_type: string | null;
  payment_status: string | null;
  purchased_at: string | null;
  valid_until: string | null;
  entitlement_status: string | null;
  is_active: boolean | null;
}

export interface PassEventRow {
  id: string | null;
  title: string | null;
  poster_url: string | null;
  screening_date: string | null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Maps the canonical entitlement view to passes. The view contains both screening and live
 * ticket sources. Unpaid rows never become passes; future paid passes remain visible as upcoming
 * even when the underlying entitlement is already active. Watch codes are deliberately not returned.
 */
export function toPasses(rows: PassRow[], events: PassEventRow[], now: number): z.input<typeof Pass>[] {
  const byId = new Map(events.flatMap((event) => (event.id ? [[event.id, event] as const] : [])));
  return rows.flatMap((row) => {
    const purchasedAt = toIso(row.purchased_at);
    if (!row.entitlement_id || !purchasedAt) return [];
    if (row.source_type === "screening" && row.payment_status !== "completed" && row.entitlement_status !== "refunded") return [];
    if (row.source_type === "live" && row.payment_status !== "paid" && row.entitlement_status !== "refunded" && row.entitlement_status !== "revoked") return [];
    if (row.source_type !== "screening" && row.source_type !== "live") return [];

    const expiry = row.valid_until ? new Date(row.valid_until).getTime() : Number.NaN;
    const event = row.screening_id ? byId.get(row.screening_id) : undefined;
    const startsAt = toIso(event?.screening_date ?? null);
    const startsInFuture = startsAt !== null && Date.parse(startsAt) > now;
    const status =
      row.entitlement_status === "refunded" ? "refunded" :
      row.entitlement_status === "revoked" ? "revoked" :
      row.entitlement_status === "expired" || (Number.isFinite(expiry) && expiry <= now) ? "expired" :
      row.entitlement_status === "pending" || startsInFuture ? "upcoming" : "active";

    return [{
      id: row.entitlement_id,
      eventId: row.screening_id,
      eventTitle: event?.title ?? null,
      posterUrl: event?.poster_url ?? null,
      startsAt,
      kind: row.ticket_type ?? row.source_type,
      status,
      purchasedAt,
      expiresAt: toIso(row.valid_until),
    }];
  });
}
