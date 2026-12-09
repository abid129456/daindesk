import { OrderStatus } from "@prisma/client";
import { hashTrackingToken } from "@/lib/order-tokens";
import { prisma } from "@/lib/prisma";
import type {
  PublicPickupOrder,
  PublicTrackedOrder,
} from "@/types/tracking";

const TRACKING_TOKEN_REGEX = /^[A-Za-z0-9_-]{16,256}$/;

/**
 * Validates a raw tracking token, hashes it with SHA-256, and fetches
 * a sanitized public order DTO without internal IDs, PII, or staff notes.
 */
export async function getPublicOrderByToken(
  token: string
): Promise<PublicTrackedOrder | null> {
  const trimmed = token.trim();
  if (!TRACKING_TOKEN_REGEX.test(trimmed)) {
    return null;
  }

  const trackingTokenHash = hashTrackingToken(trimmed);

  const order = await prisma.order.findUnique({
    where: { trackingTokenHash },
    select: {
      orderNumber: true,
      tableCodeSnapshot: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      currency: true,
      subtotal: true,
      totalAmount: true,
      placedAt: true,
      items: {
        select: {
          itemNameSnapshot: true,
          variantNameSnapshot: true,
          unitPriceSnapshot: true,
          quantity: true,
          lineTotal: true,
        },
      },
      statusHistory: {
        orderBy: { changedAt: "asc" },
        select: {
          toStatus: true,
          changedAt: true,
        },
      },
    },
  });

  if (!order) {
    return null;
  }

  return {
    orderNumber: order.orderNumber,
    tableCodeSnapshot: order.tableCodeSnapshot,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    subtotal: order.subtotal,
    totalAmount: order.totalAmount,
    placedAt: order.placedAt.toISOString(),
    items: order.items.map((item) => ({
      itemNameSnapshot: item.itemNameSnapshot,
      variantNameSnapshot: item.variantNameSnapshot,
      unitPriceSnapshot: item.unitPriceSnapshot,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    statusHistory: order.statusHistory.map((entry) => ({
      status: entry.toStatus,
      createdAt: entry.changedAt.toISOString(),
    })),
  };
}

/**
 * Fetches only READY order numbers for the public pickup display.
 * Never exposes customer PII, table codes, internal IDs, or notes.
 */
export async function getPublicReadyPickupOrders(): Promise<
  PublicPickupOrder[]
> {
  const orders = await prisma.order.findMany({
    where: {
      status: OrderStatus.READY,
    },
    orderBy: [{ updatedAt: "desc" }],
    take: 50,
    select: {
      orderNumber: true,
      updatedAt: true,
    },
  });

  return orders.map((order) => ({
    orderNumber: order.orderNumber,
    updatedAt: order.updatedAt.toISOString(),
  }));
}
