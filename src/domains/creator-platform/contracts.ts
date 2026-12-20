/**
 * DeGame Creator Platform contracts.
 *
 * These are frontend/domain contracts only. They deliberately do not assume
 * that the deferred backend schema exists. Implementations must return an
 * explicit unavailable result until a certified adapter is connected.
 */
export type ContractAvailability = "connected" | "unavailable" | "pending";

export type ServiceResult<T> =
  | { status: "connected"; data: T }
  | { status: "unavailable"; reason: string }
  | { status: "pending"; reason: string };

export type PageId = string & { readonly __brand: "PageId" };
export type BadgeId = string & { readonly __brand: "BadgeId" };
export type LedgerEntryId = string & { readonly __brand: "LedgerEntryId" };

export type PageType = "company" | "studio" | "event_organizer" | "church_ngo" | "school" | "other";
export type PageVerificationState = "verified" | "unverified" | "pending" | "suspended";

export interface PublicPageIdentity {
  id: PageId;
  handle: string;
  displayName: string;
  pageType: PageType;
  description?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
  verification: PageVerificationState;
  publicSubPages?: readonly Pick<PublicPageIdentity, "id" | "handle" | "displayName" | "logoUrl">[];
}

/**
 * The single canonical Page/Organization projection shared by public Page and
 * authenticated organization workspace screens. Existing Studio accounts are
 * references/legacy ownership context only; they are not a second Page model.
 */
export type CanonicalPageOrganization = PublicPageIdentity;

export interface OrganizationPageBinding {
  /** Existing Studio account reference, when one is already linked. */
  studioAccountId: string | null;
  /** Pending/unavailable until the canonical Page schema and adapter are deployed. */
  page: ServiceResult<CanonicalPageOrganization>;
}

export interface OrganizationPageAdapter {
  getForStudioAccount(studioAccountId: string): Promise<ServiceResult<CanonicalPageOrganization>>;
  getForCurrentUser(): Promise<ServiceResult<CanonicalPageOrganization>>;
}

/** Safe placeholder state for legacy Studio workspaces until the canonical Page adapter is deployed. */
export function pendingOrganizationPageBinding(studioAccountId: string | null): OrganizationPageBinding {
  return {
    studioAccountId,
    page: {
      status: "pending",
      reason: "Canonical Page identity is awaiting the approved Page schema and read adapter. Existing Studio account data remains the only verified organization context.",
    },
  };
}

export type StudioRole = "owner" | "admin" | "producer" | "manager" | "editor" | "live_operator" | "accountant" | "analyst" | "member";
export type PageCapability = "page.manage" | "page.publish" | "page.live.manage" | "page.finance.read" | "page.analytics.read" | "page.members.manage";

const PAGE_ROLE_CAPABILITIES: Readonly<Record<StudioRole, readonly PageCapability[]>> = {
  owner: ["page.manage", "page.publish", "page.live.manage", "page.finance.read", "page.analytics.read", "page.members.manage"],
  admin: ["page.manage", "page.publish", "page.live.manage", "page.finance.read", "page.analytics.read", "page.members.manage"],
  producer: ["page.publish", "page.analytics.read"],
  manager: ["page.publish", "page.analytics.read"],
  editor: ["page.publish"],
  live_operator: ["page.live.manage"],
  accountant: ["page.finance.read"],
  analyst: ["page.analytics.read"],
  member: [],
};

/** Maps existing Studio role values; it does not create or rewrite role records. */
export function capabilitiesForStudioRole(role: StudioRole): readonly PageCapability[] {
  return PAGE_ROLE_CAPABILITIES[role];
}

export type BadgeCategory = "trust" | "paid" | "merit";
export interface BadgeDefinition {
  id: BadgeId;
  key: string;
  label: string;
  category: BadgeCategory;
  explanation: string;
  iconUrl?: string | null;
}
export interface BadgeAssignment {
  badge: BadgeDefinition;
  awardedAt?: string | null;
  expiresAt?: string | null;
}

export type AchievementTrack = "audience" | "tickets" | "live" | "watch";
export type AchievementTier = "bronze" | "silver" | "gold" | "diamond";
export interface TrackProgress {
  track: AchievementTrack;
  tier: AchievementTier | null;
  progressPercent: number;
  currentValue: number;
  nextThreshold?: number | null;
  /** Must come from an authoritative server-calculated contract. */
  asOf: string;
}
export interface VirtualPlaque {
  id: string;
  title: string;
  track: AchievementTrack;
  tier: AchievementTier;
  awardedAt: string;
  publicUrl?: string | null;
}

export type CreatorProgressionLevel = "creator" | "affiliate" | "partner";
export interface CreatorProgression {
  current: CreatorProgressionLevel;
  next: CreatorProgressionLevel | null;
  progressPercent: number;
  qualificationSummary: string;
  asOf: string;
}
export interface FastTrackApplicationInput {
  motivation: string;
  evidenceUrls: readonly string[];
}

export interface ReferralAttributionInput {
  referralCode: string;
  referredUserId: string;
  conversionReference: string;
  occurredAt: string;
}
export interface ReferralLink {
  url: string;
  promoCode: string;
  expiresAt?: string | null;
}
export interface LedgerBackedReferralEarning {
  ledgerEntryId: LedgerEntryId;
  amountMinor: number;
  currency: string;
  state: "pending" | "available" | "reversed" | "paid";
  occurredAt: string;
  /** Reference into the existing wallet ledger; never a parallel balance. */
  sourceLedger: "wallet_ledger";
}

export interface CreatorPlatformService {
  getPublicPage(handle: string): Promise<ServiceResult<PublicPageIdentity>>;
  getPageBadges(pageId: PageId): Promise<ServiceResult<readonly BadgeAssignment[]>>;
  getTrackProgress(pageId: PageId): Promise<ServiceResult<readonly TrackProgress[]>>;
  getPlaques(pageId: PageId): Promise<ServiceResult<readonly VirtualPlaque[]>>;
  getProgression(): Promise<ServiceResult<CreatorProgression>>;
  applyForFastTrack(input: FastTrackApplicationInput): Promise<ServiceResult<{ applicationId: string }>>;
  getReferralLink(): Promise<ServiceResult<ReferralLink>>;
  getReferralEarnings(): Promise<ServiceResult<readonly LedgerBackedReferralEarning[]>>;
}

/** Safe default until the corresponding backend contract is deployed and certified. */
export const deferredCreatorPlatformService: CreatorPlatformService = {
  async getPublicPage() { return { status: "unavailable", reason: "Organization Page backend contract is awaiting deployment and certification." }; },
  async getPageBadges() { return { status: "unavailable", reason: "Badge registry backend contract is awaiting deployment and certification." }; },
  async getTrackProgress() { return { status: "unavailable", reason: "Server-calculated achievement contract is awaiting deployment and certification." }; },
  async getPlaques() { return { status: "unavailable", reason: "Plaque issuance contract is awaiting deployment and certification." }; },
  async getProgression() { return { status: "unavailable", reason: "Creator progression backend contract is awaiting deployment and certification." }; },
  async applyForFastTrack() { return { status: "unavailable", reason: "Fast-track applications are not enabled until the backend contract is deployed." }; },
  async getReferralLink() { return { status: "unavailable", reason: "Referral attribution contract is awaiting deployment and certification." }; },
  async getReferralEarnings() { return { status: "unavailable", reason: "Referral earnings are unavailable until ledger-backed attribution is deployed." }; },
};
