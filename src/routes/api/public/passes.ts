import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PassesOutput, toPasses } from "@/lib/api-schemas/passes";

export const Route = createFileRoute("/api/public/passes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyPasses",
        summary: "The signed-in viewer's paid passes, newest first.",
        output: PassesOutput,
        handler: async ({ supabase }) => {
          // Row-level security limits this to the caller's own tickets.
          const tickets = await supabase
            .from("screening_tickets")
            .select("id, screening_id, ticket_kind, payment_status, created_at, expires_at, refunded_at")
            .eq("payment_status", "completed")
            .order("created_at", { ascending: false })
            .limit(100);
          if (tickets.error) throw tickets.error;
          const ids = [...new Set(tickets.data.flatMap((row) => (row.screening_id ? [row.screening_id] : [])))];
          const events =
            ids.length > 0
              ? await supabase
                  .from("public_screenings_catalog")
                  .select("id, title, poster_url, screening_date")
                  .in("id", ids)
              : { data: [], error: null };
          if (events.error) throw events.error;
          return { passes: toPasses(tickets.data, events.data, Date.now()) };
        },
      }),
    ),
  },
});
