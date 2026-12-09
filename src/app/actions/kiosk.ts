"use server";

import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  TableStatus,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  generateTrackingToken,
  generateUniqueOrderNumber,
  hashTrackingToken,
} from "@/lib/order-tokens";
import { prisma } from "@/lib/prisma";
import {
  kioskCheckoutSchema,
  tableEntrySchema,
  type KioskCheckoutInput,
  type TableEntryInput,
} from "@/lib/validations/kiosk";
import { cashPaymentAdapter } from "@/server/services/payment/cash-payment.adapter";
import { isRateLimited } from "@/server/services/security/rate-limit.service";
import { canUseTableForKiosk } from "@/lib/orders/table-occupancy";
import { reconcileTableByCode, reconcileTableOperationalStatus } from "@/server/services/tables/table-operations.service";
import { KIOSK_ORDER_REVALIDATE_PATHS } from "@/lib/kiosk/order-flow";

export interface ValidateTableResult {
  success: boolean;
  message: string;
  tableCode?: string;
}

export interface CreateKioskOrderResult {
  success: boolean;
  message: string;
  orderNumber?: string;
  trackingToken?: string;
  totalAmount?: number;
  currency?: string;
  tableCode?: string;
}

/**
 * Validates a Table ID against RestaurantTable on the server.
 */
export async function validateKioskTableAction(
  input: TableEntryInput
): Promise<ValidateTableResult> {
  try {
    if (
      await isRateLimited({
        headers: await headers(),
        scope: "kiosk-table-validation",
        limit: 40,
        windowMs: 10 * 60 * 1000,
      })
    ) {
      return { success: false, message: "Too many checkout attempts. Please wait and try again." };
    }

    const parsed = tableEntrySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid Table ID.",
      };
    }

    const table = await reconcileTableByCode(parsed.data.tableCode);

    if (!table) {
      return {
        success: false,
        message: `Table "${parsed.data.tableCode}" was not found or is inactive.`,
      };
    }

    if (!table.isActive) {
      return {
        success: false,
        message: `Table "${parsed.data.tableCode}" was not found or is inactive.`,
      };
    }

    if (!canUseTableForKiosk(table.isActive, table.status)) {
      return {
        success: false,
        message: `Table ${table.code} is currently ${table.status.toLowerCase().replace(/_/g, " ")} and cannot accept new kiosk orders.`,
      };
    }

    return {
      success: true,
      message: "Table verified.",
      tableCode: table.code,
    };
  } catch (error) {
    console.error("Table validation failed:", error);
    return {
      success: false,
      message: "Unable to verify table right now. Please try again.",
    };
  }
}

/**
 * Guest kiosk checkout action.
 * Calculates all prices server-side from MongoDB, validates table & item availability,
 * creates Order + OrderItems + OrderStatusHistory + Payment atomically.
 */
export async function createKioskOrderAction(
  input: KioskCheckoutInput
): Promise<CreateKioskOrderResult> {
  try {
    if (
      await isRateLimited({
        headers: await headers(),
        scope: "kiosk-checkout",
        limit: 12,
        windowMs: 10 * 60 * 1000,
      })
    ) {
      return { success: false, message: "Too many checkout attempts. Please wait and try again." };
    }

    const parsed = kioskCheckoutSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message:
          parsed.error.issues[0]?.message ??
          "Please review your cart and checkout details.",
      };
    }

    const data = parsed.data;

    // 1. Re-verify table eligibility on the server
    const table = await reconcileTableByCode(data.tableCode);

    if (!table || !canUseTableForKiosk(table.isActive, table.status)) {
      return {
        success: false,
        message: "This table is no longer available for kiosk ordering.",
      };
    }

    // 2. Fetch referenced MenuItems and MenuVariants from MongoDB
    const uniqueItemIds = Array.from(
      new Set(data.items.map((item) => item.menuItemId))
    );

    const dbItems = await prisma.menuItem.findMany({
      where: { id: { in: uniqueItemIds } },
      include: {
        category: { select: { isActive: true } },
        variants: true,
      },
    });

    const itemMap = new Map(dbItems.map((item) => [item.id, item]));

    // 3. Validate availability and compute immutable server-side price snapshots
    const orderItemsData: Array<{
      menuItemId: string;
      variantId: string | null;
      itemNameSnapshot: string;
      variantNameSnapshot: string | null;
      unitPriceSnapshot: number;
      quantity: number;
      lineTotal: number;
      notes: string | null;
    }> = [];

    let subtotal = 0;

    for (const reqItem of data.items) {
      const dbItem = itemMap.get(reqItem.menuItemId);
      if (
        !dbItem ||
        !dbItem.category.isActive ||
        !dbItem.isAvailable ||
        dbItem.isSoldOut
      ) {
        return {
          success: false,
          message: dbItem
            ? `"${dbItem.name}" is currently unavailable or sold out.`
            : "One or more selected menu items could not be found.",
        };
      }

      let unitPrice = dbItem.basePrice;
      let variantName: string | null = null;
      let resolvedVariantId: string | null = null;

      if (reqItem.variantId) {
        const dbVariant = dbItem.variants.find(
          (v) => v.id === reqItem.variantId
        );
        if (!dbVariant || !dbVariant.isAvailable || dbVariant.isSoldOut) {
          return {
            success: false,
            message: `Selected variant for "${dbItem.name}" is unavailable or sold out.`,
          };
        }
        unitPrice = dbVariant.price;
        variantName = dbVariant.name;
        resolvedVariantId = dbVariant.id;
      }

      const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
      subtotal = Number((subtotal + lineTotal).toFixed(2));

      orderItemsData.push({
        menuItemId: dbItem.id,
        variantId: resolvedVariantId,
        itemNameSnapshot: dbItem.name,
        variantNameSnapshot: variantName,
        unitPriceSnapshot: unitPrice,
        quantity: reqItem.quantity,
        lineTotal,
        notes: reqItem.notes || null,
      });
    }

    const taxAmount = 0;
    const totalAmount = subtotal;
    const currency = "BDT";

    // 4. Generate tracking token (store SHA-256 hash only) & unique 5-char Order Number
    const trackingToken = generateTrackingToken();
    const trackingTokenHash = hashTrackingToken(trackingToken);

    let createdOrderNumber: string | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const orderNumber = await generateUniqueOrderNumber();

      try {
        await prisma.$transaction(async (tx) => {
          const tableClaim = await tx.restaurantTable.updateMany({
            where: {
              id: table.id,
              code: table.code,
              isActive: true,
              status: TableStatus.AVAILABLE,
              updatedAt: table.updatedAt,
            },
            data: { status: TableStatus.OCCUPIED },
          });
          if (tableClaim.count !== 1) {
            throw new Error("KIOSK_TABLE_UNAVAILABLE");
          }

          const order = await tx.order.create({
            data: {
              orderNumber,
              trackingTokenHash,
              tableId: table.id,
              tableCodeSnapshot: table.code,
              customerName: data.customerName || null,
              customerPhone: data.customerPhone || null,
              notes: data.notes || null,
              status: OrderStatus.RECEIVED,
              paymentMethod: PaymentMethod.CASH,
              paymentStatus: PaymentStatus.PENDING,
              currency,
              subtotal,
              taxAmount,
              totalAmount,
              items: {
                create: orderItemsData,
              },
              statusHistory: {
                create: {
                  fromStatus: null,
                  toStatus: OrderStatus.RECEIVED,
                  note: "Order placed via self-service kiosk (Cash at counter).",
                },
              },
            },
            select: { id: true, orderNumber: true },
          });

          const paymentResult = await cashPaymentAdapter.initiatePayment({
            orderId: order.id,
            amount: totalAmount,
            currency,
            method: "CASH",
          });

          await tx.payment.create({
            data: {
              orderId: order.id,
              method: PaymentMethod.CASH,
              status: PaymentStatus.PENDING,
              amount: totalAmount,
              currency,
              gatewayReference: paymentResult.referenceId ?? null,
            },
          });

          await reconcileTableOperationalStatus(tx, table.id);

          createdOrderNumber = order.orderNumber;
        });

        break;
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002"
        ) {
          continue;
        }
        throw err;
      }
    }

    if (!createdOrderNumber) {
      return {
        success: false,
        message: "Could not assign a unique Order Number. Please try again.",
      };
    }

    for (const path of KIOSK_ORDER_REVALIDATE_PATHS) {
      revalidatePath(path);
    }

    return {
      success: true,
      message: "Order placed successfully.",
      orderNumber: createdOrderNumber,
      trackingToken,
      totalAmount,
      currency,
      tableCode: table.code,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "KIOSK_TABLE_UNAVAILABLE") {
      return { success: false, message: "This table is no longer available. Refresh and choose an available table." };
    }
    console.error("Failed to create kiosk order:", error);
    return {
      success: false,
      message: "Unable to place your order right now. Please try again.",
    };
  }
}
