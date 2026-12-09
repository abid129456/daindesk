import type { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";

export interface AdminOrderItemRow {
  id: string;
  itemNameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  notes: string | null;
}

export interface AdminOrderPaymentRow {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
  gatewayTransactionId: string | null;
  gatewayReference: string | null;
  paidAt: string | null;
  collectedByName: string | null;
}

export interface AdminOrderHistoryRow {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedByName: string | null;
  changedAt: string;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  tableCodeSnapshot: string;
  customerName: string | null;
  customerPhone: string | null;
  notes: string | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  placedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  items: AdminOrderItemRow[];
  payments: AdminOrderPaymentRow[];
  statusHistory: AdminOrderHistoryRow[];
}
