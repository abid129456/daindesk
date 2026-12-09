import { ReservationStatus, TableStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getReconciledTableStatus } from "@/server/services/tables/table-status-rules";
import { TABLE_OCCUPANCY_ORDER_WHERE } from "@/lib/orders/table-occupancy";

class TableStatusConflictError extends Error {}

async function withReconciliationRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(operation);
    } catch (error) {
      const serializationConflict =
        error instanceof Error && "code" in error && error.code === "P2034";
      if (
        attempt === 2 ||
        (!(error instanceof TableStatusConflictError) && !serializationConflict)
      ) {
        throw error;
      }
    }
  }
  throw new TableStatusConflictError("Table status changed concurrently.");
}

/** Reconcile operational status from persisted orders/reservations in a transaction. */
export async function reconcileTableOperationalStatus(
  tx: Prisma.TransactionClient,
  tableId: string
): Promise<void> {
  const table = await tx.restaurantTable.findUnique({
    where: { id: tableId },
    select: { id: true, isActive: true, status: true, updatedAt: true },
  });
  if (!table || table.status === TableStatus.OUT_OF_SERVICE) {
    return;
  }

  const [activeOrder, approvedReservation] = table.isActive
    ? await Promise.all([
        tx.order.findFirst({
          where: { tableId, ...TABLE_OCCUPANCY_ORDER_WHERE },
          select: { id: true },
        }),
        tx.reservation.findFirst({
          where: { tableId, status: ReservationStatus.APPROVED },
          select: { id: true },
        }),
      ])
    : [null, null];

  const targetStatus = getReconciledTableStatus({
    currentStatus: table.status,
    isActive: table.isActive,
    hasActiveOrder: Boolean(activeOrder),
    hasApprovedReservation: Boolean(approvedReservation),
  });

  if (table.status === targetStatus) return;

  const update = await tx.restaurantTable.updateMany({
    where: {
      id: table.id,
      isActive: table.isActive,
      status: table.status,
      updatedAt: table.updatedAt,
    },
    data: { status: targetStatus },
  });
  if (update.count !== 1) {
    throw new TableStatusConflictError(
      "Table status changed concurrently; retry the operation."
    );
  }
}

/** Reconcile a single table and return its current kiosk-relevant state atomically. */
export async function reconcileTableByCode(code: string) {
  return withReconciliationRetry(async (tx) => {
    const table = await tx.restaurantTable.findUnique({
      where: { code },
      select: { id: true },
    });
    if (!table) return null;

    await reconcileTableOperationalStatus(tx, table.id);
    return tx.restaurantTable.findUnique({
      where: { id: table.id },
      select: {
        id: true,
        code: true,
        name: true,
        capacity: true,
        isActive: true,
        status: true,
        updatedAt: true,
      },
    });
  });
}

/** Repair stale derived statuses before showing Admin or kiosk table lists. */
export async function reconcileAllTableOperationalStatuses(): Promise<void> {
  const tables = await prisma.restaurantTable.findMany({
    where: { status: { not: TableStatus.OUT_OF_SERVICE } },
    select: { id: true },
    orderBy: { id: "asc" },
  });

  for (const table of tables) {
    await withReconciliationRetry((tx) =>
      reconcileTableOperationalStatus(tx, table.id)
    );
  }
}
