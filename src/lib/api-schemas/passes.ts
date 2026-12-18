import { z } from "zod/v4";

// One pass the signed-in viewer holds. Watch codes and payment references stay on the server.
export const Pass = z.object({
  id: z.uuid(),
  eventId: z.uuid().nullable(),
  eventTitle: z.string().nullable(),
  posterUrl: z.string().nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  // "live", "replay", "combo" or "screening" today; the phone labels any other value "Pass".
  kind: z.string(),
  status: z.enum(["active", "expired", "refunded"]),
  purchasedAt: z.iso.datetime({ offset: true }),
  expiresAt: z.iso.datetime({ offset: true }).nullable(),
});

export const PassesOutput = z.object({ passes: z.array(Pass) });

export interface PassRow {
  id: string;
  screening_id: string | null;
  ticket_kind: string | null;
  payment_status: string | null;
  created_at: string;
  expires_at: string | null;
  refunded_at: string | null;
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
 * Maps ticket rows to passes. Only a ticket whose payment completed is a pass: a pending or failed
 * order is never listed. A refunded pass stays listed as refunded; one past its expiry as expired.
 */
export function toPasses(rows: PassRow[], events: PassEventRow[], now: number): z.input<typeof Pass>[] {
  const byId = new Map(events.flatMap((event) => (event.id ? [[event.id, event] as const] : [])));
  return rows.flatMap((row) => {
    const purchasedAt = toIso(row.created_at);
    if (row.payment_status !== "completed" || !purchasedAt) return [];
    const event = row.screening_id ? byId.get(row.screening_id) : undefined;
    const expiresAt = toIso(row.expires_at);
    const status = row.refunded_at
      ? ("refunded" as const)
      : expiresAt && new Date(expiresAt).getTime() <= now
        ? ("expired" as const)
        : ("active" as const);
    return [
      {
        id: row.id,
        eventId: row.screening_id,
        eventTitle: event?.title ?? null,
        posterUrl: event?.poster_url ?? null,
        startsAt: toIso(event?.screening_date ?? null),
        kind: row.ticket_kind ?? "screening",
        status,
        purchasedAt,
        expiresAt,
      },
    ];
  });
}
