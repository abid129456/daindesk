import assert from "node:assert/strict";
import test from "node:test";
import { TableStatus } from "@prisma/client";
import {
  canOpenKioskMenu,
  getKioskTableHref,
  normalizeKioskTableCode,
} from "@/lib/kiosk-navigation";

test("available table cards link directly to the matching kiosk menu route", () => {
  assert.equal(getKioskTableHref("T04"), "/kiosk/T04");
  assert.equal(getKioskTableHref("Window 4"), "/kiosk/Window%204");
});

test("direct kiosk menu access accepts only active available tables", () => {
  assert.equal(
    canOpenKioskMenu({ isActive: true, status: TableStatus.AVAILABLE }),
    true
  );
  assert.equal(
    canOpenKioskMenu({ isActive: false, status: TableStatus.AVAILABLE }),
    false
  );
  assert.equal(
    canOpenKioskMenu({ isActive: true, status: TableStatus.OCCUPIED }),
    false
  );
  assert.equal(
    canOpenKioskMenu({ isActive: true, status: TableStatus.RESERVED }),
    false
  );
  assert.equal(
    canOpenKioskMenu({ isActive: true, status: TableStatus.OUT_OF_SERVICE }),
    false
  );
  assert.equal(canOpenKioskMenu(null), false);
});

test("direct kiosk route normalizes table codes consistently", () => {
  assert.equal(normalizeKioskTableCode("t04"), "T04");
  assert.equal(normalizeKioskTableCode("%20t04%20"), "T04");
});
