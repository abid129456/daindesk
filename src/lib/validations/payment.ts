import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;

export const collectCashPaymentSchema = z.object({
  paymentId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid payment ID."),
});

export type CollectCashPaymentInput = z.infer<typeof collectCashPaymentSchema>;
