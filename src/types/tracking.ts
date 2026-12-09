import type { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";

export interface PublicTrackedOrderItem {
  itemNameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

export interface PublicOrderStatusHistoryItem {
  status: OrderStatus;
  createdAt: string;
}

export interface PublicTrackedOrder {
  orderNumber: string;
  tableCodeSnapshot: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  currency: string;
  subtotal: number;
  totalAmount: number;
  placedAt: string;
  items: PublicTrackedOrderItem[];
  statusHistory: PublicOrderStatusHistoryItem[];
}

export interface PublicPickupOrder {
  orderNumber: string;
  updatedAt: string;
}
