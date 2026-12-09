import { OrderStatus } from "@prisma/client";
import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  RECEIVED: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  PREPARING: [OrderStatus.READY, OrderStatus.CANCELLED],
  READY: [OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

export const adminUpdateOrderStatusSchema = z.object({
  orderId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid order ID"),
  nextStatus: z.nativeEnum(OrderStatus),
  note: z
    .string()
    .trim()
    .max(300, "Status note must be at most 300 characters")
    .optional()
    .or(z.literal("")),
});

export type AdminUpdateOrderStatusInput = z.infer<
  typeof adminUpdateOrderStatusSchema
>;
