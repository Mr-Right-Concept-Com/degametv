import { canManageStudioInvitation, canManageStudioMember, type StudioActorAccess } from "./creator-team-permissions.ts";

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
