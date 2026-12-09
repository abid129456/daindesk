"use server";

import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { reconcileTableOperationalStatus } from "@/server/services/tables/table-operations.service";
import { isPaidCancellationBlocked } from "@/lib/orders/payment-rules";
import {
  ALLOWED_ORDER_TRANSITIONS,
  adminUpdateOrderStatusSchema,
  type AdminUpdateOrderStatusInput,
} from "@/lib/validations/order";

export interface UpdateOrderStatusResult {
  success: boolean;
  message: string;
}

/**
 * Admin-only action to transition an order's status and log OrderStatusHistory.
 * Never modifies payment status or totals.
 */
export async function updateOrderStatusAction(
  input: AdminUpdateOrderStatusInput
): Promise<UpdateOrderStatusResult> {
  try {
    const admin = await requireAdminAction();

    const parsed = adminUpdateOrderStatusSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid order update.",
      };
    }

    const { orderId, nextStatus, note } = parsed.data;

    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        tableId: true,
      },
    });

    if (!existing) {
      return { success: false, message: "Order not found." };
    }

    if (existing.status === OrderStatus.COMPLETED && nextStatus === OrderStatus.CANCELLED) {
      return {
        success: false,
        message: "Completed orders cannot be cancelled.",
      };
    }

    if (
      nextStatus === OrderStatus.CANCELLED &&
      isPaidCancellationBlocked(existing.paymentStatus, false)
    ) {
      return {
        success: false,
        message:
          "This order has a collected payment and cannot be cancelled without a refund workflow.",
      };
    }

    const allowedTargets = ALLOWED_ORDER_TRANSITIONS[existing.status];
    if (!allowedTargets.includes(nextStatus)) {
      return {
        success: false,
        message: `Cannot transition order #${existing.orderNumber} from ${existing.status} to ${nextStatus}.`,
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (nextStatus === OrderStatus.CANCELLED) {
        const collectedCashPayment = await tx.payment.findFirst({
          where: {
            orderId: existing.id,
            method: PaymentMethod.CASH,
            status: PaymentStatus.PAID,
          },
          select: { id: true },
        });

        if (
          isPaidCancellationBlocked(
            existing.paymentStatus,
            Boolean(collectedCashPayment)
          )
        ) {
          return "paid" as const;
        }
      }

      const result = await tx.order.updateMany({
        where: {
          id: existing.id,
          status: existing.status,
          ...(nextStatus === OrderStatus.CANCELLED
            ? { paymentStatus: { not: PaymentStatus.PAID } }
            : {}),
        },
        data: {
          status: nextStatus,
          completedAt:
            nextStatus === OrderStatus.COMPLETED ? new Date() : undefined,
          cancelledAt:
            nextStatus === OrderStatus.CANCELLED ? new Date() : undefined,
        },
      });

      if (result.count === 0) {
        return false;
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: existing.id,
          fromStatus: existing.status,
          toStatus: nextStatus,
          note: note || null,
          changedById: admin.id,
        },
      });

      if (existing.tableId) {
        await reconcileTableOperationalStatus(tx, existing.tableId);
      }

      return true;
    });

    if (updated === "paid") {
      return {
        success: false,
        message:
          "This order has a collected cash payment and cannot be cancelled without a refund workflow.",
      };
    }

    if (!updated) {
      return {
        success: false,
        message:
          nextStatus === OrderStatus.CANCELLED
            ? `Order #${existing.orderNumber} status or payment changed. Refresh and review it; orders with collected payments cannot be cancelled without a refund workflow.`
            : `Order #${existing.orderNumber} status has changed concurrently. Please refresh the page and try again.`,
      };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/tables");
    revalidatePath("/kiosk");
    revalidatePath("/kiosk/[tableId]", "page");

    return {
      success: true,
      message: `Order #${existing.orderNumber} updated to ${nextStatus}.`,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: error.message };
    }
    console.error("Failed to update order status:", error);
    return {
      success: false,
      message: "Unable to update order status. Please try again.",
    };
  }
}
