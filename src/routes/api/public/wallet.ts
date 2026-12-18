import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { WalletBalances } from "@/lib/api-schemas/account";

export const Route = createFileRoute("/api/public/wallet")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyWalletBalances",
        summary: "The signed-in viewer's personal wallet balance per currency, read from the ledger.",
        output: WalletBalances,
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.rpc("get_my_personal_wallet_balances");
          if (error) throw error;
          return {
            balances: (data ?? []).map((row) => ({ currency: row.currency, amount: Number(row.balance_major) })),
          };
        },
      }),
    ),
  },
});
