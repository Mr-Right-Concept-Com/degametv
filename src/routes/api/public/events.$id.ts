import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { EventDetail, toEventDetail } from "@/lib/api-schemas/event";

export const Route = createFileRoute("/api/public/events/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getEvent",
        summary: "One published premiere or live event.",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: EventDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("public_screenings_catalog")
            .select(
              "id, slug, title, description, poster_url, banner_url, screening_date, live_started_at, live_ended_at, live_replay_ready_at, cancelled_at, age_rating, duration",
            )
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          const event = data ? toEventDetail(data, Date.now()) : null;
          if (!event) throw apiError(404, "Event not found");
          return event;
        },
      }),
    ),
  },
});
