import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { KitchenOrderCard, KitchenOrderStatus } from "@/types/chef";

const KITCHEN_STATUSES: OrderStatus[] = [
  OrderStatus.RECEIVED,
  OrderStatus.PREPARING,
  OrderStatus.READY,
];

/**
 * Fetches active kitchen orders (RECEIVED, PREPARING, READY) with only kitchen-required fields.
 * Excludes payment, refund, and customer PII fields.
 */
export async function getKitchenOrders(): Promise<KitchenOrderCard[]> {
  const rows = await prisma.order.findMany({
    where: {
      status: { in: KITCHEN_STATUSES },
    },
    orderBy: [{ placedAt: "asc" }],
    take: 100,
    select: {
      id: true,
      orderNumber: true,
      tableCodeSnapshot: true,
      notes: true,
      status: true,
      placedAt: true,
      items: {
        select: {
          id: true,
          itemNameSnapshot: true,
          variantNameSnapshot: true,
          quantity: true,
          notes: true,
        },
      },
    },
  });

  return rows.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    tableCodeSnapshot: order.tableCodeSnapshot,
    notes: order.notes,
    status: order.status as KitchenOrderStatus,
    placedAt: order.placedAt.toISOString(),
    items: order.items,
  }));
}
