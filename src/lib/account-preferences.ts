import { z } from "zod";

export const ACCOUNT_INTERESTS = [
  "Films & series",
  "Live entertainment",
  "Music",
  "Sports & gaming",
  "Faith & community",
  "Premieres & events",
  "Short-form video",
  "Education & talk",
] as const;

export const AccountPreferencesSchema = z.object({
  displayName: z.string().max(80).default(""),
  handle: z.string().max(30).default(""),
  interests: z.array(z.enum(ACCOUNT_INTERESTS)).max(ACCOUNT_INTERESTS.length).default([]),
  notifications: z.object({
    product: z.boolean().default(true),
    creator: z.boolean().default(true),
    event: z.boolean().default(true),
  }).default({ product: true, creator: true, event: true }),
  completed: z.boolean().default(false),
});

export type AccountPreferences = z.infer<typeof AccountPreferencesSchema>;

export const DEFAULT_ACCOUNT_PREFERENCES: AccountPreferences = AccountPreferencesSchema.parse({});

export function parseAccountPreferences(value: unknown): AccountPreferences | null {
  const parsed = AccountPreferencesSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Completed account settings are authoritative; incomplete local drafts can resume onboarding. */
export function mergeAccountPreferences(
  account: AccountPreferences | null,
  local: AccountPreferences | null,
): AccountPreferences {
  if (account?.completed) return account;
  return AccountPreferencesSchema.parse({
    ...DEFAULT_ACCOUNT_PREFERENCES,
    ...(account ?? {}),
    ...(local ?? {}),
    notifications: {
      ...DEFAULT_ACCOUNT_PREFERENCES.notifications,
      ...(account?.notifications ?? {}),
      ...(local?.notifications ?? {}),
    },
  });
}
