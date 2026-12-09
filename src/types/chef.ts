import type { OrderStatus } from "@prisma/client";

export type KitchenOrderStatus = Extract<
  OrderStatus,
  "RECEIVED" | "PREPARING" | "READY"
>;

export interface KitchenOrderItem {
  id: string;
  itemNameSnapshot: string;
  variantNameSnapshot: string | null;
  quantity: number;
  notes: string | null;
}

export interface KitchenOrderCard {
  id: string;
  orderNumber: string;
  tableCodeSnapshot: string;
  notes: string | null;
  status: KitchenOrderStatus;
  placedAt: string;
  items: KitchenOrderItem[];
}
