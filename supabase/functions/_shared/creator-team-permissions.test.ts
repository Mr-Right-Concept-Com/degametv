import {
  canManageStudioInvitation,
  canManageStudioMember,
  hasStudioCapability,
} from "./creator-team-permissions.ts";

function expect(actual: boolean, expected: boolean, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, received ${actual}`);
}

Deno.test("account owners retain every studio capability", () => {
  const owner = { isAccountOwner: true, role: null };
  const capabilities = [
    "manage_content", "publish_content", "operate_live", "moderate_live",
    "manage_team", "view_analytics", "view_finance", "manage_payouts", "manage_promotions",
  ] as const;
  for (const capability of capabilities) {
    expect(hasStudioCapability(owner, capability), true, `owner capability ${capability}`);
  }
  expect(canManageStudioMember(owner, "ADMIN"), true, "owner can manage admin");
  expect(canManageStudioInvitation(owner, "ADMIN"), true, "owner can invite admin");
});

Deno.test("admins can manage operational members but cannot manage peer admins", () => {
  const admin = { isAccountOwner: false, role: "ADMIN" as const };
  expect(canManageStudioMember(admin, "PRODUCER"), true, "admin manages producer");
  expect(canManageStudioMember(admin, "BROADCASTER"), true, "admin manages broadcaster");
  expect(canManageStudioMember(admin, "ADMIN", "PRODUCER"), false, "admin cannot manage peer admin");
  expect(canManageStudioMember(admin, "PRODUCER", "ADMIN"), false, "admin cannot promote a member to admin");
  expect(canManageStudioMember(admin, "OWNER"), false, "admin cannot manage account owner");
  expect(canManageStudioInvitation(admin, "PRODUCER"), true, "admin invites producer");
  expect(canManageStudioInvitation(admin, "ADMIN"), false, "admin cannot invite admin");
});

Deno.test("specialist roles receive only their declared capabilities", () => {
  const producer = { isAccountOwner: false, role: "PRODUCER" as const };
  expect(hasStudioCapability(producer, "manage_content"), true, "producer manages content");
  expect(hasStudioCapability(producer, "publish_content"), true, "producer publishes content");
  expect(hasStudioCapability(producer, "manage_team"), false, "producer cannot manage team");

  const broadcaster = { isAccountOwner: false, role: "BROADCASTER" as const };
  expect(hasStudioCapability(broadcaster, "operate_live"), true, "broadcaster operates live");
  expect(hasStudioCapability(broadcaster, "manage_content"), false, "broadcaster cannot manage content");

  const moderator = { isAccountOwner: false, role: "MODERATOR" as const };
  expect(hasStudioCapability(moderator, "moderate_live"), true, "moderator moderates live");
  expect(hasStudioCapability(moderator, "operate_live"), false, "moderator cannot operate live");

  const finance = { isAccountOwner: false, role: "FINANCE_VIEWER" as const };
  expect(hasStudioCapability(finance, "view_finance"), true, "finance viewer reads finance");
  expect(hasStudioCapability(finance, "manage_payouts"), false, "finance viewer cannot manage payouts");
});
