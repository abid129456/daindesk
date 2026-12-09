import assert from "node:assert/strict";
import test from "node:test";
import {
  hasReservationTimeConflict,
  hasSufficientTableCapacity,
} from "@/lib/validations/reservation-rules";

const at = (minute: number) => new Date(2028, 5, 1, 12, minute);

test("table capacity accepts exact fit and rejects insufficient or invalid parties", () => {
  assert.equal(hasSufficientTableCapacity(4, 4), true);
  assert.equal(hasSufficientTableCapacity(3, 4), false);
  assert.equal(hasSufficientTableCapacity(4, 0), false);
});

test("reservation overlaps are blocked but adjacent bookings are allowed", () => {
  const candidate = { reservationAt: at(30), durationMinutes: 60 };
  assert.equal(
    hasReservationTimeConflict(candidate, [
      { reservationAt: at(-30), durationMinutes: 60 },
    ]),
    false
  );
  assert.equal(
    hasReservationTimeConflict(candidate, [
      { reservationAt: at(29), durationMinutes: 60 },
    ]),
    true
  );
  assert.equal(
    hasReservationTimeConflict(candidate, [
      { reservationAt: at(40), durationMinutes: 10 },
    ]),
    true
  );
});
