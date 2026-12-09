import assert from "node:assert/strict";
import test from "node:test";
import { parseReservationDateTime } from "@/lib/validations/reservation";

test("reservation date parser rejects impossible calendar dates", () => {
  assert.equal(parseReservationDateTime("2028-02-30", "18:00"), null);
  assert.equal(parseReservationDateTime("2028-04-31", "18:00"), null);
  assert.equal(parseReservationDateTime("2028-02-29", "18:00")?.getDate(), 29);
});

test("reservation date parser rejects out-of-range clock values", () => {
  assert.equal(parseReservationDateTime("2028-05-20", "24:00"), null);
  assert.equal(parseReservationDateTime("2028-05-20", "12:60"), null);
  assert.equal(parseReservationDateTime("2028-05-20", "09:30")?.getHours(), 9);
});
