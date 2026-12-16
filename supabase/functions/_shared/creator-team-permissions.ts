export type StudioTeamRole = "OWNER" | "ADMIN" | "PRODUCER" | "BROADCASTER" | "FINANCE_VIEWER" | "MODERATOR";

export interface StudioActorAccess {
  isAccountOwner: boolean;
  role: StudioTeamRole | null;
}

export type StudioCapability =
  | "manage_team"
  | "manage_content"
  | "publish_content"
  | "operate_live"
  | "moderate_live"
  | "view_finance"
  | "manage_payouts"
  | "manage_promotions"
  | "view_analytics";

const OWNER_CAPABILITIES: readonly StudioCapability[] = [
  "manage_team", "manage_content", "publish_content", "operate_live",
  "moderate_live", "view_finance", "manage_payouts", "manage_promotions",
  "view_analytics",
];

const ROLE_CAPABILITIES: Readonly<Record<Exclude<StudioTeamRole, "OWNER">, readonly StudioCapability[]>> = {
  ADMIN: ["manage_team", "manage_content", "publish_content", "operate_live", "moderate_live", "view_finance", "manage_promotions", "view_analytics"],
  PRODUCER: ["manage_content", "publish_content", "view_analytics"],
  BROADCASTER: ["operate_live", "moderate_live"],
  FINANCE_VIEWER: ["view_finance", "view_analytics"],
  MODERATOR: ["moderate_live"],
};

/** A single deny-by-default capability map shared by route and server-action guards. */
export function hasStudioCapability(actor: StudioActorAccess, capability: StudioCapability): boolean {
  if (actor.isAccountOwner || actor.role === "OWNER") return OWNER_CAPABILITIES.includes(capability);
  if (!actor.role) return false;
  return ROLE_CAPABILITIES[actor.role].includes(capability);
}

export function canManageStudioMember(actor: StudioActorAccess, targetRole: StudioTeamRole, nextRole?: Exclude<StudioTeamRole, "OWNER">): boolean {
  if (!hasStudioCapability(actor, "manage_team")) return false;
  if (targetRole === "OWNER") return false;
  if (actor.isAccountOwner || actor.role === "OWNER") return true;
  return targetRole !== "ADMIN" && nextRole !== "ADMIN";
}

export function canManageStudioInvitation(actor: StudioActorAccess, invitationRole: Exclude<StudioTeamRole, "OWNER">): boolean {
  if (!hasStudioCapability(actor, "manage_team")) return false;
  return actor.isAccountOwner || actor.role === "OWNER" || invitationRole !== "ADMIN";
}
