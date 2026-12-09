import { OrderStatus, PaymentStatus, TableStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";

export const TABLE_OCCUPANCY_ORDER_WHERE = {
  OR: [
    {
      status: {
        notIn: [OrderStatus.CANCELLED, OrderStatus.COMPLETED],
      },
    },
    {
      status: OrderStatus.COMPLETED,
      paymentStatus: { not: PaymentStatus.PAID },
    },
  ],
} satisfies Prisma.OrderWhereInput;

export function orderRequiresTableOccupancy(
  status: OrderStatus,
  paymentStatus: PaymentStatus
): boolean {
  return (
    status !== OrderStatus.CANCELLED &&
    !(status === OrderStatus.COMPLETED && paymentStatus === PaymentStatus.PAID)
  );
}

export function canUseTableForKiosk(
  isActive: boolean,
  status: TableStatus
): boolean {
  return isActive && status === TableStatus.AVAILABLE;
}
