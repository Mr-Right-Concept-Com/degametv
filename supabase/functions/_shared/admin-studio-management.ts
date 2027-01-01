export const PLATFORM_ADMIN_ROLES = ["super_admin", "platform_admin"] as const;

export function hasPlatformAdminRole(roles: readonly { role: string }[]): boolean {
  return roles.some(({ role }) => (PLATFORM_ADMIN_ROLES as readonly string[]).includes(role));
}

export interface CreatorAccountRecord {
  id: string;
  user_id: string;
  tier: string;
  status: string;
  verification_status: string;
  entity_type: string | null;
  company_name: string | null;
  rights_declared: boolean;
  cac_doc_path: string | null;
  instant_live_enabled: boolean;
  created_at: string;
}

export function toCreatorAccountSummary(row: CreatorAccountRecord) {
  return {
    id: row.id,
    user_id: row.user_id,
    tier: row.tier,
    status: row.status,
    verification_status: row.verification_status,
    entity_type: row.entity_type,
    company_name: row.company_name,
    rights_declared: row.rights_declared,
    instant_live_enabled: row.instant_live_enabled,
    created_at: row.created_at,
    business_evidence_complete: row.verification_status === "APPROVED"
      && row.rights_declared === true
      && Boolean(row.cac_doc_path),
  };
}

export interface StudioApplicationRecord {
  id: string;
  user_id: string;
  tier: string;
  company_name: string | null;
  cac_number: string | null;
  tax_identifier_suffix: string | null;
  payout_bank_suffix: string | null;
  payout_account_name: string | null;
  base_currency: string | null;
  bank_name: string | null;
  cac_doc_path: string | null;
  rights_declared: boolean;
  seats: number;
  status: string;
  created_at: string;
  review_notes: string | null;
}

export function toStudioApplicationSummary(
  row: StudioApplicationRecord,
  applicant: { full_name: string | null; email: string | null } | null,
  cacDocumentUrl: string | null,
) {
  return {
    id: row.id,
    user_id: row.user_id,
    tier: row.tier,
    company_name: row.company_name,
    cac_number: row.cac_number,
    tax_identifier_suffix: row.tax_identifier_suffix,
    payout_bank_suffix: row.payout_bank_suffix,
    payout_account_name: row.payout_account_name,
    base_currency: row.base_currency,
    bank_name: row.bank_name,
    rights_declared: row.rights_declared,
    seats: row.seats,
    status: row.status,
    created_at: row.created_at,
    review_notes: row.review_notes,
    applicant_name: applicant?.full_name ?? null,
    applicant_email: applicant?.email ?? null,
    cac_document_available: Boolean(row.cac_doc_path),
    cac_document_url: cacDocumentUrl,
  };
}

export type CreatorActionFailure = { status: 400 | 403 | 404 | 409 | 503; code: string };

/** Convert database RPC failures to stable, non-sensitive API contracts. */
export function mapCreatorActionFailure(message: string, code?: string): CreatorActionFailure {
  const normalized = message.toLowerCase();
  if (normalized.includes("self_review_forbidden") || normalized.includes("self_management_forbidden")) {
    return { status: 403, code: "CREATOR_SELF_ACTION_FORBIDDEN" };
  }
  if (normalized.includes("creator_identity_role_required")) {
    return { status: 409, code: "CREATOR_IDENTITY_REQUIRED" };
  }
  if (normalized.includes("business_evidence_required")) {
    return { status: 409, code: "CREATOR_BUSINESS_EVIDENCE_REQUIRED" };
  }
  if (normalized.includes("business_document_missing")) {
    return { status: 409, code: "CREATOR_BUSINESS_DOCUMENT_MISSING" };
  }
  if (normalized.includes("studio_application_not_pending")) {
    return { status: 409, code: "STUDIO_APPLICATION_STATE_CONFLICT" };
  }
  if (normalized.includes("review_reason_required") || normalized.includes("moderation_reason_required")
      || normalized.includes("admin_reason_required") || normalized.includes("invalid_decision")
      || normalized.includes("invalid_creator_action") || normalized.includes("invalid_creator_tier")
      || normalized.includes("invalid_content_moderation_action") || normalized.includes("invalid_live_permission_action")) {
    return { status: 400, code: "CREATOR_ACTION_INVALID" };
  }
  if (code === "42501" || normalized.includes("forbidden") || normalized.includes("platform_admin_required")) {
    return { status: 403, code: "ADMIN_ACTION_FORBIDDEN" };
  }
  if (code === "P0002" || normalized.includes("not_found")) {
    return { status: 404, code: "CREATOR_RESOURCE_NOT_FOUND" };
  }
  if (code === "22023" || normalized.includes("reason_required") || normalized.includes("invalid_")) {
    return { status: 400, code: "CREATOR_ACTION_INVALID" };
  }
  if (code === "23514" || normalized.includes("not_approvable") || normalized.includes("not_rejectable")
      || normalized.includes("not_restorable") || normalized.includes("not_takedown_eligible")
      || normalized.includes("only_approved") || normalized.includes("only_published")
      || normalized.includes("approved_non_viewer")) {
    return { status: 409, code: "CREATOR_STATE_CONFLICT" };
  }
  return { status: 503, code: "CREATOR_ACTION_UNAVAILABLE" };
}
