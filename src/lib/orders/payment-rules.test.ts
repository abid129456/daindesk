import assert from "node:assert/strict";
import test from "node:test";
import { PaymentStatus } from "@prisma/client";
import { isPaidCancellationBlocked } from "@/lib/orders/payment-rules";

test("cancellation is blocked when payment is paid or collected cash exists", () => {
  assert.equal(isPaidCancellationBlocked(PaymentStatus.PAID, false), true);
  assert.equal(isPaidCancellationBlocked(PaymentStatus.PENDING, true), true);
  assert.equal(isPaidCancellationBlocked(PaymentStatus.PENDING, false), false);
});
