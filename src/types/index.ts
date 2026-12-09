export type StaffRole = "ADMIN" | "CHEF";

export type PaymentMethod = "CASH" | "BKASH" | "NAGAD";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
