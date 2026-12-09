import { OrderStatus } from "@prisma/client";
import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;

export const ALLOWED_CHEF_TRANSITIONS: Partial<
  Record<OrderStatus, OrderStatus>
> = {
  RECEIVED: OrderStatus.PREPARING,
  PREPARING: OrderStatus.READY,
};

export const chefUpdateOrderStatusSchema = z.object({
  orderId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid order ID"),
  expectedFromStatus: z.enum(["RECEIVED", "PREPARING"]),
  nextStatus: z.enum(["PREPARING", "READY"]),
});

export type ChefUpdateOrderStatusInput = z.infer<
  typeof chefUpdateOrderStatusSchema
>;
