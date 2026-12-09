import type {
  PaymentIntentInput,
  PaymentIntentResult,
  PaymentProviderAdapter,
} from "@/server/services/payment/payment.service";

/**
 * Cash-at-counter payment adapter.
 * Orders remain PENDING until an ADMIN collects payment at the counter.
 */
export class CashPaymentAdapter implements PaymentProviderAdapter {
  readonly method = "CASH" as const;

  async initiatePayment(
    input: PaymentIntentInput
  ): Promise<PaymentIntentResult> {
    return {
      provider: "CASH",
      status: "PENDING",
      referenceId: `CASH-${input.orderId}`,
    };
  }
}

export const cashPaymentAdapter = new CashPaymentAdapter();
