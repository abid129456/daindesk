import assert from "node:assert/strict";
import test from "node:test";
import {
  OrderStatus as AllOrderStatuses,
  PaymentStatus as AllPaymentStatuses,
  OrderStatus,
  PaymentStatus,
  TableStatus,
} from "@prisma/client";
import { getReconciledTableStatus } from "@/server/services/tables/table-status-rules";
import {
  canUseTableForKiosk,
  orderRequiresTableOccupancy,
} from "@/lib/orders/table-occupancy";

test("completed and paid order no longer requires table occupancy", () => {
  assert.equal(
    orderRequiresTableOccupancy(OrderStatus.COMPLETED, PaymentStatus.PAID),
    false
  );
  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.OCCUPIED,
      isActive: true,
      hasActiveOrder: false,
      hasApprovedReservation: false,
    }),
    TableStatus.AVAILABLE
  );
});

test("completed but unpaid order continues to require table occupancy", () => {
  assert.equal(
    orderRequiresTableOccupancy(OrderStatus.COMPLETED, PaymentStatus.PENDING),
    true
  );
  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.OCCUPIED,
      isActive: true,
      hasActiveOrder: true,
      hasApprovedReservation: false,
    }),
    TableStatus.OCCUPIED
  );
  assert.equal(
    orderRequiresTableOccupancy(OrderStatus.COMPLETED, PaymentStatus.FAILED),
    true
  );
});

test("every order/payment status pair follows the table occupancy rule", () => {
  for (const status of Object.values(AllOrderStatuses)) {
    for (const paymentStatus of Object.values(AllPaymentStatuses)) {
      const expected =
        status !== OrderStatus.CANCELLED &&
        !(status === OrderStatus.COMPLETED && paymentStatus === PaymentStatus.PAID);
      assert.equal(
        orderRequiresTableOccupancy(status, paymentStatus),
        expected,
        `${status} + ${paymentStatus}`
      );
    }
  }
});

test("another active order keeps the table occupied", () => {
  const completedPaidOrderRequiresOccupancy = orderRequiresTableOccupancy(
    OrderStatus.COMPLETED,
    PaymentStatus.PAID
  );
  const anotherActiveOrderRequiresOccupancy = orderRequiresTableOccupancy(
    OrderStatus.RECEIVED,
    PaymentStatus.PENDING
  );
  assert.equal(
    completedPaidOrderRequiresOccupancy,
    false
  );
  assert.equal(
    anotherActiveOrderRequiresOccupancy,
    true
  );
  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.OCCUPIED,
      isActive: true,
      hasActiveOrder:
        completedPaidOrderRequiresOccupancy ||
        anotherActiveOrderRequiresOccupancy,
      hasApprovedReservation: false,
    }),
    TableStatus.OCCUPIED
  );
});

test("only active available tables pass kiosk availability validation", () => {
  assert.equal(canUseTableForKiosk(true, TableStatus.AVAILABLE), true);
  assert.equal(canUseTableForKiosk(false, TableStatus.AVAILABLE), false);
  assert.equal(canUseTableForKiosk(true, TableStatus.OCCUPIED), false);
  assert.equal(canUseTableForKiosk(true, TableStatus.RESERVED), false);
  assert.equal(canUseTableForKiosk(true, TableStatus.OUT_OF_SERVICE), false);
});

test("multiple orders and reservations preserve occupancy priority", () => {
  const orders = [
    { status: OrderStatus.COMPLETED, paymentStatus: PaymentStatus.PAID },
    { status: OrderStatus.CANCELLED, paymentStatus: PaymentStatus.PENDING },
    { status: OrderStatus.RECEIVED, paymentStatus: PaymentStatus.PENDING },
  ];
  const hasOccupyingOrder = orders.some((order) =>
    orderRequiresTableOccupancy(order.status, order.paymentStatus)
  );
  const approvedReservationCount = 2;

  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.RESERVED,
      isActive: true,
      hasActiveOrder: hasOccupyingOrder,
      hasApprovedReservation: approvedReservationCount > 0,
    }),
    TableStatus.OCCUPIED
  );

  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.OCCUPIED,
      isActive: true,
      hasActiveOrder: false,
      hasApprovedReservation: approvedReservationCount > 0,
    }),
    TableStatus.RESERVED
  );
});

test("inactive tables reconcile to out of service and manual out of service is preserved", () => {
  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.AVAILABLE,
      isActive: false,
      hasActiveOrder: false,
      hasApprovedReservation: false,
    }),
    TableStatus.OUT_OF_SERVICE
  );
  assert.equal(
    getReconciledTableStatus({
      currentStatus: TableStatus.OUT_OF_SERVICE,
      isActive: true,
      hasActiveOrder: true,
      hasApprovedReservation: true,
    }),
    TableStatus.OUT_OF_SERVICE
  );
});
