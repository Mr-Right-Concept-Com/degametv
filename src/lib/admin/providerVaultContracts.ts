import { z } from 'zod';

const presenceSchema = z.enum(['PRESENT', 'MISSING']);

export const vaultDiagnosticsSchema = z.object({
  secretStoreAdapter: z.string().min(1),
  secretStoreConfigured: presenceSchema,
  encryptionKey: presenceSchema,
  apiUrl: presenceSchema.optional(),
  vaultAssertionKey: presenceSchema.optional(),
  diagnosticsReachable: z.boolean().optional(),
}).passthrough();

export const vaultSelfTestSuccessSchema = z.object({
  ok: z.literal(true),
  adapter: z.string().min(1),
  roundTrip: z.literal(true),
  cleanup: z.literal('completed'),
}).passthrough();

export const vaultDataPlaneSelfTestSuccessSchema = z.object({
  success: z.literal(true),
  stages: z.object({
    save: z.literal(true),
    resolve: z.literal(true),
    delete: z.literal(true),
    unauthenticated: z.literal(true),
  }),
  unauthenticatedStatus: z.literal(401),
}).passthrough();

export type VaultDiagnostics = z.infer<typeof vaultDiagnosticsSchema>;
export type VaultSelfTestSuccess = z.infer<typeof vaultSelfTestSuccessSchema>;
export type VaultDataPlaneSelfTestSuccess = z.infer<typeof vaultDataPlaneSelfTestSuccessSchema>;
