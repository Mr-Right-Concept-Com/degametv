import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { toWhatsOnItems, WhatsOnOutput } from "@/lib/api-schemas/whats-on";

// How far back a listing stays on the bill after its start time, so a premiere in progress is still shown.
const RECENT_WINDOW_MS = 12 * 60 * 60 * 1000;

export const Route = createFileRoute("/api/public/whats-on")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listWhatsOn",
        summary: "Published premieres and live events that are on now or coming up.",
        public: true,
        output: WhatsOnOutput,
        handler: async ({ supabase }) => {
          const now = Date.now();
          const since = new Date(now - RECENT_WINDOW_MS).toISOString();
          const columns =
            "id, slug, title, poster_url, banner_url, screening_date, live_started_at, live_ended_at, age_rating, duration";
          const [live, upcoming, past] = await Promise.all([
            // A broadcast remains live until its authoritative end timestamp is set; its scheduled
            // start may be many hours old and must not age it out of the live directory.
            supabase
              .from("public_screenings_catalog")
              .select(columns)
              .is("cancelled_at", null)
              .not("live_started_at", "is", null)
              .is("live_ended_at", null)
              .order("live_started_at", { ascending: false })
              .limit(40),
            supabase
              .from("public_screenings_catalog")
              .select(columns)
              .is("cancelled_at", null)
              .gte("screening_date", since)
              .order("screening_date", { ascending: true })
              .limit(40),
            supabase
              .from("public_screenings_catalog")
              .select(columns)
              .is("cancelled_at", null)
              .lt("screening_date", since)
              .order("screening_date", { ascending: false })
              .limit(20),
          ]);
          if (live.error) throw live.error;
          if (upcoming.error) throw upcoming.error;
          if (past.error) throw past.error;

          const liveItems = toWhatsOnItems(live.data);
          const liveIds = new Set(liveItems.map((item) => item.id));
          const upcomingItems = toWhatsOnItems(upcoming.data).filter((item) => !liveIds.has(item.id));
          // A premiere that has already screened is never shown as live, whatever its broadcast timestamps say.
          const pastItems = toWhatsOnItems(past.data)
            .filter((item) => !liveIds.has(item.id))
            .map((item) => ({ ...item, isLive: false }));
          return { items: [...liveItems, ...upcomingItems], past: pastItems };
        },
      }),
    ),
  },
});
