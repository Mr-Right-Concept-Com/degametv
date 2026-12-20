import {
  canManageStudioInvitation,
  canManageStudioMember,
  hasStudioCapability,
  type StudioRole,
} from "./creator-team-permissions.ts";

function expect(actual: boolean, expected: boolean, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, received ${actual}`);
}

Deno.test("account owners retain every studio capability", () => {
  const owner = { isAccountOwner: true, role: null };
  for (const capability of [
    "manage_content", "publish_content", "manage_live", "moderate_live",
    "manage_team", "view_analytics", "view_finance", "manage_payouts",
  ]) {
    expect(hasStudioCapability(owner, capability), true, `owner capability ${capability}`);
  }
  expect(canManageStudioMember(owner, "OWNER"), true, "owner can manage owner role");
  expect(canManageStudioInvitation(owner, "ADMIN"), true, "owner can invite admin");
});

Deno.test("admins can manage operational members but cannot grant owner or admin", () => {
  const admin = { isAccountOwner: false, role: "ADMIN" as StudioRole };
  expect(canManageStudioMember(admin, "PRODUCER"), true, "admin manages producer");
  expect(canManageStudioMember(admin, "BROADCASTER"), true, "admin manages broadcaster");
  expect(canManageStudioMember(admin, "ADMIN"), false, "admin cannot manage peer admin");
  expect(canManageStudioMember(admin, "OWNER"), false, "admin cannot manage owner");
  expect(canManageStudioInvitation(admin, "PRODUCER"), true, "admin invites producer");
  expect(canManageStudioInvitation(admin, "ADMIN"), false, "admin cannot invite admin");
  expect(canManageStudioInvitation(admin, "OWNER"), false, "admin cannot invite owner");
});

Deno.test("specialist roles receive only their declared capabilities", () => {
  const producer = { isAccountOwner: false, role: "PRODUCER" as StudioRole };
  expect(hasStudioCapability(producer, "manage_content"), true, "producer manages content");
  expect(hasStudioCapability(producer, "publish_content"), true, "producer publishes content");
  expect(hasStudioCapability(producer, "manage_team"), false, "producer cannot manage team");

  const broadcaster = { isAccountOwner: false, role: "BROADCASTER" as StudioRole };
  expect(hasStudioCapability(broadcaster, "manage_live"), true, "broadcaster operates live");
  expect(hasStudioCapability(broadcaster, "manage_content"), false, "broadcaster cannot manage content");

  const moderator = { isAccountOwner: false, role: "MODERATOR" as StudioRole };
  expect(hasStudioCapability(moderator, "moderate_live"), true, "moderator moderates live");
  expect(hasStudioCapability(moderator, "manage_live"), false, "moderator cannot operate live");

  const finance = { isAccountOwner: false, role: "FINANCE_VIEWER" as StudioRole };
  expect(hasStudioCapability(finance, "view_finance"), true, "finance viewer reads finance");
  expect(hasStudioCapability(finance, "manage_payouts"), false, "finance viewer cannot manage payouts");
});
