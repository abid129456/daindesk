import type { PaymentMethod, PaymentStatus } from "@/types";

export interface PaymentIntentInput {
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
}

export interface PaymentIntentResult {
  provider: PaymentMethod;
  status: PaymentStatus;
  redirectUrl?: string;
  referenceId?: string;
}

/**
 * Payment gateway abstraction for DineDesk.
 * Supports Cash-at-counter and future bKash / Nagad gateway integrations.
 */
export interface PaymentProviderAdapter {
  readonly method: PaymentMethod;
  initiatePayment(input: PaymentIntentInput): Promise<PaymentIntentResult>;
}
