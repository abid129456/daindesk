"use server";

import { OrderStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireChefAction } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { reconcileTableOperationalStatus } from "@/server/services/tables/table-operations.service";
import {
  ALLOWED_CHEF_TRANSITIONS,
  chefUpdateOrderStatusSchema,
  type ChefUpdateOrderStatusInput,
} from "@/lib/validations/chef";

export interface ChefUpdateOrderResult {
  success: boolean;
  message: string;
}

/**
 * Chef-only Server Action for advancing kitchen orders:
 *   RECEIVED -> PREPARING
 *   PREPARING -> READY
 * Uses an atomic conditional update inside a transaction to prevent concurrent conflicts.
 */
export async function chefUpdateOrderStatusAction(
  input: ChefUpdateOrderStatusInput
): Promise<ChefUpdateOrderResult> {
  try {
    const chef = await requireChefAction();

    const parsed = chefUpdateOrderStatusSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid status update.",
      };
    }

    const { orderId, expectedFromStatus, nextStatus } = parsed.data;
    const validTarget = ALLOWED_CHEF_TRANSITIONS[expectedFromStatus];

    if (!validTarget || validTarget !== nextStatus) {
      return {
        success: false,
        message: `Chefs can only transition ${expectedFromStatus} to ${validTarget ?? "a valid next stage"}.`,
      };
    }

    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        tableId: true,
      },
    });

    if (!existing) {
      return { success: false, message: "Order not found." };
    }

    if (existing.status !== expectedFromStatus) {
      return {
        success: false,
        message: `Order #${existing.orderNumber} was already updated to ${existing.status}. Refreshing queue.`,
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({
        where: {
          id: existing.id,
          status: expectedFromStatus as OrderStatus,
        },
        data: {
          status: nextStatus as OrderStatus,
        },
      });

      if (result.count === 0) {
        return false;
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: existing.id,
          fromStatus: expectedFromStatus as OrderStatus,
          toStatus: nextStatus as OrderStatus,
          note: `Updated by Chef (${chef.name}) in KDS.`,
          changedById: chef.id,
        },
      });

      if (existing.tableId) {
        await reconcileTableOperationalStatus(tx, existing.tableId);
      }

      return true;
    });

    if (!updated) {
      return {
        success: false,
        message: `Order #${existing.orderNumber} was updated concurrently by another user.`,
      };
    }

    revalidatePath("/chef/kitchen");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/tables");
    revalidatePath("/kiosk");
    revalidatePath("/kiosk/[tableId]", "page");

    return {
      success: true,
      message: `Order #${existing.orderNumber} moved to ${nextStatus}.`,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: error.message };
    }
    console.error("Chef status update failed:", error);
    return {
      success: false,
      message: "Unable to update order status. Please try again.",
    };
  }
}
