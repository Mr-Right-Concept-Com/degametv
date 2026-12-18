import { z } from "zod/v4";

// The signed-in viewer's own account summary. Verification documents and payout details never leave the server.
export const Account = z.object({
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  identityVerified: z.boolean(),
});

export const WalletBalances = z.object({
  balances: z.array(z.object({ currency: z.string(), amount: z.number() })),
});

export interface AccountRow {
  display_name: string | null;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  kyc_status: string | null;
}

/** A viewer is shown as identity-verified only when the profile's review status is exactly "verified". */
export function toAccount(row: AccountRow | null): z.input<typeof Account> {
  return {
    displayName: row?.display_name?.trim() || row?.full_name?.trim() || null,
    email: row?.email ?? null,
    avatarUrl: row?.avatar_url ?? null,
    identityVerified: row?.kyc_status === "verified",
  };
}
