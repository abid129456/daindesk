import assert from "node:assert/strict";
import test from "node:test";
import { isCurrentStaffSession } from "@/lib/auth/staff-session";

const updatedAt = new Date("2028-01-01T00:00:00.000Z");

test("staff sessions require an active account and the current account timestamp", () => {
  assert.equal(
    isCurrentStaffSession(updatedAt.toISOString(), { isActive: true, updatedAt }),
    true
  );
  assert.equal(
    isCurrentStaffSession(updatedAt.toISOString(), { isActive: false, updatedAt }),
    false
  );
  assert.equal(
    isCurrentStaffSession(new Date("2028-01-02T00:00:00.000Z").toISOString(), {
      isActive: true,
      updatedAt,
    }),
    false
  );
  assert.equal(isCurrentStaffSession(undefined, { isActive: true, updatedAt }), false);
});
