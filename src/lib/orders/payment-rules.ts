import { PaymentStatus } from "@prisma/client";

export function isPaidCancellationBlocked(
  paymentStatus: PaymentStatus,
  hasCollectedCashPayment: boolean
): boolean {
  return paymentStatus === PaymentStatus.PAID || hasCollectedCashPayment;
}
