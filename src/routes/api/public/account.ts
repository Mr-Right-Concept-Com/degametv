import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Account, toAccount } from "@/lib/api-schemas/account";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyAccount",
        summary: "The signed-in viewer's own profile summary.",
        output: Account,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select("display_name, full_name, email, avatar_url, kyc_status")
            .eq("user_id", userId)
            .maybeSingle();
          if (error) throw error;
          return toAccount(data);
        },
      }),
    ),
  },
});
