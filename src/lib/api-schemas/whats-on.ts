import { z } from "zod/v4";

// One listing on the phone's "What's on" screen. Prices are left out on purpose:
// they are computed server-side at checkout from screening data and platform settings.
export const WhatsOnItem = z.object({
  id: z.uuid(),
  slug: z.string().nullable(),
  title: z.string(),
  posterUrl: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  isLive: z.boolean(),
  ageRating: z.string().nullable(),
  durationMinutes: z.number().nullable(),
});

// `items` is what is on now or coming up; `past` is the most recent premieres that have already screened.
export const WhatsOnOutput = z.object({ items: z.array(WhatsOnItem), past: z.array(WhatsOnItem) });

export interface WhatsOnRow {
  id: string | null;
  slug: string | null;
  title: string | null;
  poster_url: string | null;
  banner_url: string | null;
  screening_date: string | null;
  live_started_at: string | null;
  live_ended_at: string | null;
  age_rating: string | null;
  duration: number | null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Maps catalogue rows to listings, live first and then by start time; rows without an id or title are dropped. */
export function toWhatsOnItems(rows: WhatsOnRow[]): z.input<typeof WhatsOnItem>[] {
  return rows
    .flatMap((row) =>
      row.id && row.title
        ? [
            {
              id: row.id,
              slug: row.slug,
              title: row.title,
              posterUrl: row.poster_url,
              bannerUrl: row.banner_url,
              startsAt: toIso(row.screening_date),
              isLive: Boolean(row.live_started_at) && !row.live_ended_at,
              ageRating: row.age_rating,
              durationMinutes: row.duration,
            },
          ]
        : [],
    )
    .sort((a, b) => Number(b.isLive) - Number(a.isLive));
}
