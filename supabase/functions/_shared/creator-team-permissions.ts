export type StudioTeamRole = "OWNER" | "ADMIN" | "PRODUCER" | "BROADCASTER" | "FINANCE_VIEWER" | "MODERATOR";

export interface StudioActorAccess {
  isAccountOwner: boolean;
  role: StudioTeamRole | null;
}

export function canManageStudioMember(actor: StudioActorAccess, targetRole: StudioTeamRole, nextRole?: Exclude<StudioTeamRole, "OWNER">): boolean {
  if (!actor.isAccountOwner && actor.role !== "OWNER" && actor.role !== "ADMIN") return false;
  if (targetRole === "OWNER") return false;
  if (actor.isAccountOwner || actor.role === "OWNER") return true;
  return targetRole !== "ADMIN" && nextRole !== "ADMIN";
}

export function canManageStudioInvitation(actor: StudioActorAccess, invitationRole: Exclude<StudioTeamRole, "OWNER">): boolean {
  if (!actor.isAccountOwner && actor.role !== "OWNER" && actor.role !== "ADMIN") return false;
  return actor.isAccountOwner || actor.role === "OWNER" || invitationRole !== "ADMIN";
}
