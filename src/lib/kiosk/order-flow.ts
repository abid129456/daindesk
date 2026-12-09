export const KIOSK_ORDER_REVALIDATE_PATHS = [
  "/admin",
  "/admin/tables",
  "/kiosk",
  "/chef",
] as const;

export interface KioskOrderSubmissionResult {
  success: boolean;
  message: string;
  orderNumber?: string;
  trackingToken?: string;
  totalAmount?: number;
  currency?: string;
}

export interface KioskOrderConfirmation {
  orderNumber: string;
  trackingHref: string;
  totalAmount: number;
  currency: string;
}

export function getKioskOrderConfirmation(
  result: KioskOrderSubmissionResult,
  fallback: { totalAmount: number; currency: string }
): KioskOrderConfirmation | null {
  if (!result.success || !result.orderNumber || !result.trackingToken) {
    return null;
  }

  return {
    orderNumber: result.orderNumber,
    trackingHref: `/track/${encodeURIComponent(result.trackingToken)}`,
    totalAmount: result.totalAmount ?? fallback.totalAmount,
    currency: result.currency ?? fallback.currency,
  };
}

export function getKioskOrderConfirmationHref(
  result: KioskOrderSubmissionResult
): string | null {
  if (!result.success || !result.orderNumber || !result.trackingToken) {
    return null;
  }

  return `/kiosk/confirmation/${encodeURIComponent(result.trackingToken)}`;
}
