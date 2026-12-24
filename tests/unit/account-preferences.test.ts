import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_ACCOUNT_PREFERENCES,
  mergeAccountPreferences,
  parseAccountPreferences,
} from "../../src/lib/account-preferences.ts";

test("account preference parser rejects unknown interests and malformed notification values", () => {
  assert.equal(parseAccountPreferences({
    displayName: "Viewer",
    handle: "",
    interests: ["Unknown category"],
    notifications: { product: true, creator: true, event: true },
    completed: false,
  }), null);
  assert.equal(parseAccountPreferences({
    displayName: "Viewer",
    handle: "",
    interests: [],
    notifications: { product: "yes", creator: true, event: true },
    completed: false,
  }), null);
});

test("completed account preferences override stale local onboarding drafts", () => {
  const account = parseAccountPreferences({
    displayName: "Account Name",
    handle: "account",
    interests: ["Music"],
    notifications: { product: false, creator: true, event: false },
    completed: true,
  });
  const local = parseAccountPreferences({
    displayName: "Old Local Name",
    handle: "old",
    interests: ["Films & series"],
    notifications: { product: true, creator: false, event: true },
    completed: false,
  });
  assert.ok(account);
  assert.ok(local);
  assert.deepEqual(mergeAccountPreferences(account, local), account);
});

test("incomplete account state can resume a validated local draft", () => {
  const local = parseAccountPreferences({
    displayName: "Draft Name",
    handle: "draft",
    interests: ["Live entertainment"],
    notifications: { product: false, creator: true, event: false },
    completed: false,
  });
  assert.ok(local);
  assert.deepEqual(mergeAccountPreferences(null, local), local);
});

test("missing preference fields receive safe defaults", () => {
  assert.deepEqual(parseAccountPreferences({}), DEFAULT_ACCOUNT_PREFERENCES);
});
