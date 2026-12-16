import { canManageStudioInvitation, canManageStudioMember, hasStudioCapability, type StudioActorAccess } from "./creator-team-permissions.ts";

const owner: StudioActorAccess = { isAccountOwner: true, role: "OWNER" };
const admin: StudioActorAccess = { isAccountOwner: false, role: "ADMIN" };
const producer: StudioActorAccess = { isAccountOwner: false, role: "PRODUCER" };

Deno.test("studio owner can manage administrator and non-owner memberships", () => {
  if (!canManageStudioMember(owner, "ADMIN", "PRODUCER")) throw new Error("Owner must be able to change administrator roles.");
  if (!canManageStudioMember(owner, "PRODUCER", "ADMIN")) throw new Error("Owner must be able to grant administrator access.");
  if (canManageStudioMember(owner, "OWNER", "ADMIN")) throw new Error("Owner membership must remain immutable.");
});

Deno.test("studio administrator cannot grant, change, or revoke administrator access", () => {
  if (canManageStudioMember(admin, "PRODUCER", "ADMIN")) throw new Error("Administrator must not grant administrator access.");
  if (canManageStudioMember(admin, "ADMIN", "PRODUCER")) throw new Error("Administrator must not demote another administrator.");
  if (canManageStudioMember(admin, "ADMIN")) throw new Error("Administrator must not revoke another administrator.");
  if (!canManageStudioMember(admin, "PRODUCER", "MODERATOR")) throw new Error("Administrator should manage ordinary team roles.");
});

Deno.test("non-admin team members cannot manage memberships", () => {
  if (canManageStudioMember(producer, "MODERATOR", "PRODUCER")) throw new Error("Producer must not manage team memberships.");
});

Deno.test("only the owner can issue or revoke administrator invitations", () => {
  if (canManageStudioInvitation(admin, "ADMIN")) throw new Error("Administrator must not manage administrator invitations.");
  if (!canManageStudioInvitation(admin, "PRODUCER")) throw new Error("Administrator should manage ordinary invitations.");
  if (!canManageStudioInvitation(owner, "ADMIN")) throw new Error("Owner must manage administrator invitations.");
});


Deno.test("Studio capabilities follow least-privilege role boundaries", () => {
  const cases: Array<[StudioActorAccess, string, boolean]> = [
    [owner, "manage_payouts", true],
    [admin, "manage_team", true],
    [admin, "manage_payouts", false],
    [producer, "manage_content", true],
    [producer, "publish_content", true],
    [producer, "operate_live", false],
    [producer, "view_finance", false],
    [{ isAccountOwner: false, role: "BROADCASTER" }, "operate_live", true],
    [{ isAccountOwner: false, role: "BROADCASTER" }, "view_finance", false],
    [{ isAccountOwner: false, role: "FINANCE_VIEWER" }, "view_finance", true],
    [{ isAccountOwner: false, role: "FINANCE_VIEWER" }, "manage_payouts", false],
    [{ isAccountOwner: false, role: "MODERATOR" }, "moderate_live", true],
    [{ isAccountOwner: false, role: null }, "view_analytics", false],
  ];
  for (const [actor, capability, expected] of cases) {
    if (hasStudioCapability(actor, capability as Parameters<typeof hasStudioCapability>[1]) !== expected) {
      throw new Error(`Unexpected ${capability} permission for ${actor.role ?? "unassigned"}.`);
    }
  }
});
