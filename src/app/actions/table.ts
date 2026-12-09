"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { ReservationStatus, TableStatus } from "@prisma/client";
import {
  tableActiveSchema,
  tableIdSchema,
  tableInputSchema,
  type TableInput,
} from "@/lib/validations/table";
import { TABLE_OCCUPANCY_ORDER_WHERE } from "@/lib/orders/table-occupancy";
import { reconcileTableOperationalStatus } from "@/server/services/tables/table-operations.service";

export interface TableActionResult {
  success: boolean;
  message: string;
}

function revalidateTableRoutes() {
  revalidatePath("/admin");
  revalidatePath("/admin/tables");
  revalidatePath("/kiosk");
  revalidatePath("/kiosk/[tableId]", "page");
}

function getFailureMessage(error: unknown, fallback: string): string {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return "A table with this code already exists.";
  }
  if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
    return "ADMIN access is required.";
  }
  console.error(fallback, error);
  return fallback;
}

export async function createTableAction(
  input: TableInput
): Promise<TableActionResult> {
  try {
    await requireAdminAction();
    const parsed = tableInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid table details.",
      };
    }

    const data = parsed.data;
    await prisma.$transaction(async (tx) => {
      const created = await tx.restaurantTable.create({
        data: {
          code: data.code,
          name: data.name || null,
          capacity: data.capacity,
          status: data.status,
          isActive: data.isActive,
        },
        select: { id: true },
      });
      await reconcileTableOperationalStatus(tx, created.id);
    });

    revalidateTableRoutes();
    return { success: true, message: "Table created successfully." };
  } catch (error) {
    return {
      success: false,
      message: getFailureMessage(error, "Unable to create table. Please try again."),
    };
  }
}

export async function updateTableAction(
  tableId: string,
  input: TableInput
): Promise<TableActionResult> {
  try {
    await requireAdminAction();
    const parsedId = tableIdSchema.safeParse({ tableId });
    if (!parsedId.success) {
      return { success: false, message: "Invalid table ID." };
    }

    const parsed = tableInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid table details.",
      };
    }

    const data = parsed.data;
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.restaurantTable.findUnique({
        where: { id: parsedId.data.tableId },
        select: { id: true, updatedAt: true },
      });
      if (!existing) return "missing" as const;

      if (data.status === TableStatus.AVAILABLE) {
        const [activeOrder, approvedReservation] = await Promise.all([
          tx.order.findFirst({
            where: { tableId: existing.id, ...TABLE_OCCUPANCY_ORDER_WHERE },
            select: { id: true },
          }),
          tx.reservation.findFirst({
            where: { tableId: existing.id, status: ReservationStatus.APPROVED },
            select: { id: true },
          }),
        ]);
        if (activeOrder || approvedReservation) return "in_use" as const;
      }

      const update = await tx.restaurantTable.updateMany({
        where: { id: existing.id, updatedAt: existing.updatedAt },
        data: {
          code: data.code,
          name: data.name || null,
          capacity: data.capacity,
          status: data.status,
          isActive: data.isActive,
        },
      });
      if (update.count !== 1) return "conflict" as const;

      await reconcileTableOperationalStatus(tx, existing.id);
      return "updated" as const;
    });

    if (result === "missing") return { success: false, message: "Table not found." };
    if (result === "in_use") return { success: false, message: "This table still has an active order or approved reservation and cannot be marked available." };
    if (result === "conflict") return { success: false, message: "This table changed at the same time. Refresh and try again." };

    revalidateTableRoutes();
    return { success: true, message: "Table updated successfully." };
  } catch (error) {
    return {
      success: false,
      message: getFailureMessage(error, "Unable to update table. Please try again."),
    };
  }
}

export async function setTableActiveAction(
  input: { tableId: string; isActive: boolean }
): Promise<TableActionResult> {
  try {
    await requireAdminAction();
    const parsed = tableActiveSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid table update.",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.restaurantTable.findUnique({
        where: { id: parsed.data.tableId },
        select: { id: true, updatedAt: true },
      });
      if (!existing) return "missing" as const;

      const update = await tx.restaurantTable.updateMany({
        where: { id: existing.id, updatedAt: existing.updatedAt },
        data: { isActive: parsed.data.isActive },
      });
      if (update.count !== 1) return "conflict" as const;

      await reconcileTableOperationalStatus(tx, existing.id);
      return "updated" as const;
    });
    if (result === "missing") return { success: false, message: "Table not found." };
    if (result === "conflict") return { success: false, message: "This table changed at the same time. Refresh and try again." };

    revalidateTableRoutes();
    return {
      success: true,
      message: parsed.data.isActive
        ? "Table activated successfully."
        : "Table deactivated successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: getFailureMessage(error, "Unable to update table status. Please try again."),
    };
  }
}
