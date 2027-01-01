import { z } from 'zod';
import { invokeFn } from '@/lib/invokeFn';

const successSchema = z.object({ ok: z.literal(true), result: z.unknown() }).strict();

export type CreatorAdminAction =
  | { action: 'review_studio_application'; accountId: string; decision: 'approved' | 'rejected'; reason: string }
  | { action: 'manage_creator'; userId: string; creatorAction: 'approve' | 'reject' | 'suspend' | 'update_tier'; tier?: 'Viewer' | 'Emerging Creator' | 'Professional Creator' | 'Entertainment Organisation'; reason?: string }
  | { action: 'moderate_creator_content'; contentId: string; contentAction: 'feature' | 'unfeature' | 'takedown' | 'restore'; reason?: string }
  | { action: 'set_creator_live_permission'; userId: string; enabled: boolean; reason?: string };

export function creatorAdminFailureMessage(code: unknown): string {
  switch (code) {
    case 'ADMIN_ACTION_FORBIDDEN': return 'Your administrator role does not permit this action.';
    case 'CREATOR_RESOURCE_NOT_FOUND': return 'The creator or content record no longer exists. Refresh and retry.';
    case 'CREATOR_ACTION_INVALID': return 'The action details are invalid. Check the reason and selected values.';
    case 'CREATOR_STATE_CONFLICT': return 'The creator or content has changed state. Refresh before retrying.';
    case 'CREATOR_ACTION_UNAVAILABLE': return 'Creator management is temporarily unavailable. No changes were confirmed.';
    default: return 'Creator management could not complete this action. No changes were confirmed.';
  }
}

export async function runCreatorAdminAction(payload: CreatorAdminAction): Promise<unknown> {
  const result = await invokeFn<unknown>('admin-studio-management', payload);
  if (!result.ok) throw new Error(creatorAdminFailureMessage(result.error));
  const parsed = successSchema.safeParse(result.data);
  if (!parsed.success) throw new Error('Creator management returned an invalid response. Refresh and verify the record.');
  return parsed.data.result;
}
