import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PassesOutput, toPasses } from "@/lib/api-schemas/passes";

export const Route = createFileRoute("/api/public/passes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyPasses",
        summary: "The signed-in viewer's canonical screening and live passes, newest first.",
        output: PassesOutput,
        handler: async ({ supabase }) => {
          // This security-invoker view applies the caller's existing RLS and unifies screening/live tickets.
          const entitlements = await supabase
            .from("user_ticket_entitlements")
            .select("entitlement_id, source_type, screening_id, ticket_type, payment_status, purchased_at, valid_until, entitlement_status, is_active")
            .order("purchased_at", { ascending: false })
            .limit(100);
          if (entitlements.error) throw entitlements.error;

          const ids = [...new Set(entitlements.data.flatMap((row) => (row.screening_id ? [row.screening_id] : [])))];
          const events =
            ids.length > 0
              ? await supabase
                  .from("public_screenings_catalog")
                  .select("id, title, poster_url, screening_date")
                  .in("id", ids)
              : { data: [], error: null };
          if (events.error) throw events.error;

          return { passes: toPasses(entitlements.data, events.data, Date.now()) };
        },
      }),
    ),
  },
});
