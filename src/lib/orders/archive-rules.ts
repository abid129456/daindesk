import { OrderStatus, PaymentStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";

export const ARCHIVED_ORDER_WHERE = {
  status: OrderStatus.COMPLETED,
  paymentStatus: PaymentStatus.PAID,
} satisfies Prisma.OrderWhereInput;

export const NON_ARCHIVED_ORDER_WHERE = {
  OR: [
    { status: { not: OrderStatus.COMPLETED } },
    { paymentStatus: { not: PaymentStatus.PAID } },
  ],
} satisfies Prisma.OrderWhereInput;

export function isOrderArchived(
  status: OrderStatus,
  paymentStatus: PaymentStatus
): boolean {
  return (
    status === ARCHIVED_ORDER_WHERE.status &&
    paymentStatus === ARCHIVED_ORDER_WHERE.paymentStatus
  );
}
