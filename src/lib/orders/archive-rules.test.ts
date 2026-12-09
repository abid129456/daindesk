import assert from "node:assert/strict";
import test from "node:test";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { isOrderArchived } from "@/lib/orders/archive-rules";

test("only completed orders with paid status are archived", () => {
  assert.equal(
    isOrderArchived(OrderStatus.COMPLETED, PaymentStatus.PAID),
    true
  );
  assert.equal(
    isOrderArchived(OrderStatus.COMPLETED, PaymentStatus.PENDING),
    false
  );
  assert.equal(
    isOrderArchived(OrderStatus.READY, PaymentStatus.PAID),
    false
  );
  assert.equal(
    isOrderArchived(OrderStatus.RECEIVED, PaymentStatus.PENDING),
    false
  );
  assert.equal(
    isOrderArchived(OrderStatus.CANCELLED, PaymentStatus.PAID),
    false
  );
});
