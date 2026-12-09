import assert from "node:assert/strict";
import test from "node:test";
import { TableStatus } from "@prisma/client";
import { getReconciledTableStatus } from "@/server/services/tables/table-status-rules";

const getStatus = (input: Partial<Parameters<typeof getReconciledTableStatus>[0]> = {}) =>
  getReconciledTableStatus({
    currentStatus: TableStatus.OCCUPIED,
    isActive: true,
    hasActiveOrder: false,
    hasApprovedReservation: false,
    ...input,
  });

test("table reconciliation preserves inactive and out-of-service states", () => {
  assert.equal(
    getStatus({ currentStatus: TableStatus.OUT_OF_SERVICE, hasActiveOrder: true }),
    TableStatus.OUT_OF_SERVICE
  );
  assert.equal(
    getStatus({ isActive: false, currentStatus: TableStatus.RESERVED }),
    TableStatus.OUT_OF_SERVICE
  );
});

test("table reconciliation prioritizes orders, then reservations, then availability", () => {
  assert.equal(getStatus({ hasActiveOrder: true, hasApprovedReservation: true }), TableStatus.OCCUPIED);
  assert.equal(getStatus({ hasApprovedReservation: true }), TableStatus.RESERVED);
  assert.equal(getStatus(), TableStatus.AVAILABLE);
});
