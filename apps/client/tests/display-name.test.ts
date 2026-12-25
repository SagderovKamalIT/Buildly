import assert from "node:assert/strict";
import test from "node:test";

import { displayNameStorageKey, maxDisplayNameLength, normalizeDisplayName } from "../src/profile/display-name.ts";

test("profile keeps valid names and rejects blank or oversized names", () => {
  assert.equal(normalizeDisplayName("  Камал   Сагдеров  "), "Камал Сагдеров");
  assert.equal(normalizeDisplayName("  "), null);
  assert.equal(normalizeDisplayName("а".repeat(maxDisplayNameLength))?.length, maxDisplayNameLength);
  assert.equal(normalizeDisplayName("а".repeat(maxDisplayNameLength + 1)), null);
});

test("profile keeps the guest name and stores names separately for signed-in accounts", () => {
  const guest = displayNameStorageKey();
  assert.equal(guest, "buildly.displayName.v1");
  assert.notEqual(displayNameStorageKey("account-one"), guest);
  assert.notEqual(displayNameStorageKey("account-one"), displayNameStorageKey("account-two"));
});
