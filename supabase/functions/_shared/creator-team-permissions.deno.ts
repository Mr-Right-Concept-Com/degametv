import {
  canManageStudioInvitation,
  canManageStudioMember,
  hasStudioCapability,
  type StudioActorAccess,
  type StudioCapability,
} from "./creator-team-permissions.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("account owners retain every Studio capability", () => {
  const owner: StudioActorAccess = { isAccountOwner: true, role: null };
  const capabilities: StudioCapability[] = [
    "manage_team",
    "manage_content",
    "publish_content",
    "operate_live",
    "moderate_live",
    "view_finance",
    "manage_payouts",
  ];

  for (const capability of capabilities) {
    assert(hasStudioCapability(owner, capability), `owner must retain ${capability}`);
  }
});

Deno.test("Studio admins can manage operational members but not peer administrators", () => {
  const admin: StudioActorAccess = { isAccountOwner: false, role: "ADMIN" };

  assert(canManageStudioInvitation(admin, "PRODUCER"), "admins may invite producers");
  assert(!canManageStudioInvitation(admin, "ADMIN"), "admins may not create peer admins");
  assert(
    canManageStudioMember(admin, "PRODUCER", "BROADCASTER"),
    "admins may change operational member roles",
  );
  assert(
    !canManageStudioMember(admin, "ADMIN", "PRODUCER"),
    "admins may not demote peer administrators",
  );
  assert(
    !canManageStudioMember(admin, "PRODUCER", "ADMIN"),
    "admins may not promote members to administrator",
  );
});

Deno.test("Studio operational roles remain least-privilege", () => {
  const producer: StudioActorAccess = { isAccountOwner: false, role: "PRODUCER" };
  const broadcaster: StudioActorAccess = { isAccountOwner: false, role: "BROADCASTER" };
  const moderator: StudioActorAccess = { isAccountOwner: false, role: "MODERATOR" };
  const finance: StudioActorAccess = { isAccountOwner: false, role: "FINANCE_VIEWER" };

  assert(hasStudioCapability(producer, "manage_content"), "producers may manage content");
  assert(hasStudioCapability(producer, "publish_content"), "producers may publish content");
  assert(!hasStudioCapability(producer, "operate_live"), "producers may not operate live streams");
  assert(hasStudioCapability(broadcaster, "operate_live"), "broadcasters may operate live streams");
  assert(!hasStudioCapability(broadcaster, "manage_content"), "broadcasters may not manage content");
  assert(hasStudioCapability(moderator, "moderate_live"), "moderators may moderate live sessions");
  assert(!hasStudioCapability(moderator, "view_finance"), "moderators may not view finance");
  assert(hasStudioCapability(finance, "view_finance"), "finance viewers may view finance");
  assert(!hasStudioCapability(finance, "manage_payouts"), "finance viewers may not manage payouts");
});
