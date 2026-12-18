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
          const since = new Date(Date.now() - RECENT_WINDOW_MS).toISOString();
          const { data, error } = await supabase
            .from("public_screenings_catalog")
            .select(
              "id, slug, title, poster_url, banner_url, screening_date, live_started_at, live_ended_at, age_rating, duration",
            )
            .is("cancelled_at", null)
            .gte("screening_date", since)
            .order("screening_date", { ascending: true })
            .limit(40);
          if (error) throw error;
          return { items: toWhatsOnItems(data) };
        },
      }),
    ),
  },
});
