import { z } from "zod/v4";

// One premiere or live event as the phone's detail screen shows it. Prices are left out on purpose:
// they are computed server-side at checkout from screening data and platform settings.
export const EventDetail = z.object({
  id: z.uuid(),
  slug: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  posterUrl: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  // "upcoming" before the start, "live" while the broadcast runs, "ended" afterwards, "cancelled" when called off.
  phase: z.enum(["upcoming", "live", "ended", "cancelled"]),
  replayAvailable: z.boolean(),
  ageRating: z.string().nullable(),
  durationMinutes: z.number().nullable(),
});

export interface EventRow {
  id: string | null;
  slug: string | null;
  title: string | null;
  description: string | null;
  poster_url: string | null;
  banner_url: string | null;
  screening_date: string | null;
  live_started_at: string | null;
  live_ended_at: string | null;
  live_replay_ready_at: string | null;
  cancelled_at: string | null;
  age_rating: string | null;
  duration: number | null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// How long after its start a premiere with no broadcast timestamps still counts as upcoming rather than ended.
const ENDED_AFTER_MS = 12 * 60 * 60 * 1000;

/** Where an event stands at `now`: cancellation wins, then the broadcast's own timestamps, then the start time. */
export function eventPhase(row: EventRow, now: number): z.infer<typeof EventDetail>["phase"] {
  if (row.cancelled_at) return "cancelled";
  if (row.live_ended_at) return "ended";
  if (row.live_started_at) return "live";
  const start = row.screening_date ? new Date(row.screening_date).getTime() : Number.NaN;
  if (!Number.isNaN(start) && now - start > ENDED_AFTER_MS) return "ended";
  return "upcoming";
}

export function toEventDetail(row: EventRow, now: number): z.input<typeof EventDetail> | null {
  if (!row.id || !row.title) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    posterUrl: row.poster_url,
    bannerUrl: row.banner_url,
    startsAt: toIso(row.screening_date),
    phase: eventPhase(row, now),
    replayAvailable: Boolean(row.live_replay_ready_at) && !row.cancelled_at,
    ageRating: row.age_rating,
    durationMinutes: row.duration,
  };
}
