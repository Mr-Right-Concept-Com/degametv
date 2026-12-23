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
  expect(canManageStudioM¶»§q«^