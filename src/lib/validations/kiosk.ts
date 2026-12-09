import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;
const tableCodeRegex = /^[A-Z0-9-]{2,12}$/;

export const tableEntrySchema = z.object({
  tableCode: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine(
      (val) => tableCodeRegex.test(val),
      "Enter a valid Table ID (e.g. T01)"
    ),
});

export type TableEntryInput = z.infer<typeof tableEntrySchema>;

export const kioskCheckoutItemSchema = z.object({
  menuItemId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid menu item selection"),
  variantId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid variant selection")
    .nullable()
    .optional(),
  quantity: z
    .number({ message: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .min(1, "Minimum quantity is 1")
    .max(50, "Maximum quantity per item is 50"),
  notes: z
    .string()
    .trim()
    .max(200, "Item note must be at most 200 characters")
    .optional()
    .or(z.literal("")),
});

export const kioskCheckoutSchema = z.object({
  tableCode: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => tableCodeRegex.test(val), "Invalid Table ID"),
  customerName: z
    .string()
    .trim()
    .max(100, "Name must be at most 100 characters")
    .optional()
    .or(z.literal("")),
  customerPhone: z
    .string()
    .trim()
    .max(20, "Phone must be at most 20 characters")
    .refine(
      (val) => val === "" || /^[+\d\s()-]{7,20}$/.test(val),
      "Please enter a valid phone number"
    )
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .max(300, "Order notes must be at most 300 characters")
    .optional()
    .or(z.literal("")),
  paymentMethod: z.enum(["CASH"]),
  items: z
    .array(kioskCheckoutItemSchema)
    .min(1, "Your cart is empty. Add at least one item before checking out.")
    .max(50, "Too many line items in a single order"),
});

export type KioskCheckoutInput = z.infer<typeof kioskCheckoutSchema>;
