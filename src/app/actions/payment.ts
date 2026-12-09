"use server";

import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { reconcileTableOperationalStatus } from "@/server/services/tables/table-operations.service";
import {
  collectCashPaymentSchema,
  type CollectCashPaymentInput,
} from "@/lib/validations/payment";

export interface CollectCashPaymentResult {
  success: boolean;
  message: string;
}

class PaymentCollectionConflictError extends Error {}

/** Confirms receipt of a pending cash payment at the counter. */
export async function collectCashPaymentAction(
  input: CollectCashPaymentInput
): Promise<CollectCashPaymentResult> {
  try {
    const admin = await requireAdminAction();
    const parsed = collectCashPaymentSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid payment.",
      };
    }

    const collection = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: parsed.data.paymentId },
        select: {
          id: true,
          orderId: true,
          method: true,
          status: true,
          order: {
            select: {
              orderNumber: true,
              tableId: true,
              status: true,
              paymentMethod: true,
              paymentStatus: true,
            },
          },
        },
      });

      if (!payment) {
        return { success: false as const, message: "Payment not found." };
      }

      if (payment.order.status === OrderStatus.CANCELLED) {
        return {
          success: false as const,
          message: "Cash cannot be collected for a cancelled order.",
        };
      }

      if (
        payment.method !== PaymentMethod.CASH ||
        payment.order.paymentMethod !== PaymentMethod.CASH
      ) {
        return {
          success: false as const,
          message: "Only cash payments can be collected here.",
        };
      }

      if (payment.status !== PaymentStatus.PENDING) {
        return {
          success: false as const,
          message:
            payment.status === PaymentStatus.PAID
              ? "This payment has already been collected."
              : "This payment is no longer pending.",
        };
      }

      if (payment.order.paymentStatus !== PaymentStatus.PENDING) {
        return {
          success: false as const,
          message: "The order payment status has changed. Refresh and review it.",
        };
      }

      const paidAt = new Date();
      const paymentUpdate = await tx.payment.updateMany({
        where: {
          id: payment.id,
          method: PaymentMethod.CASH,
          status: PaymentStatus.PENDING,
        },
        data: {
          status: PaymentStatus.PAID,
          collectedById: admin.id,
          paidAt,
        },
      });

      if (paymentUpdate.count !== 1) {
        return {
          success: false as const,
          message:
            "This payment was already collected or changed by another admin. Refresh and review it.",
        };
      }

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: payment.orderId,
          paymentMethod: PaymentMethod.CASH,
          paymentStatus: PaymentStatus.PENDING,
          status: { not: OrderStatus.CANCELLED },
        },
        data: { paymentStatus: PaymentStatus.PAID },
      });

      if (orderUpdate.count !== 1) {
        throw new PaymentCollectionConflictError(
          "The order payment status changed during collection."
        );
      }

      if (payment.order.tableId) {
        await reconcileTableOperationalStatus(tx, payment.order.tableId);
      }

      return {
        success: true as const,
        message: `Cash payment for order #${payment.order.orderNumber} collected successfully.`,
      };
    });

    if (!collection.success) return collection;

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/tables");
    revalidatePath("/kiosk");
    revalidatePath("/kiosk/[tableId]", "page");
    return collection;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: "ADMIN access is required." };
    }
    if (error instanceof PaymentCollectionConflictError) {
      return {
        success: false,
        message:
          "The order payment status changed during collection. No payment was recorded. Refresh and review it.",
      };
    }

    console.error("Cash payment collection failed:", error);
    return {
      success: false,
      message: "Unable to collect this payment. Please refresh and try again.",
    };
  }
}
