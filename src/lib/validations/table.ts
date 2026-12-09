import { TableStatus } from "@prisma/client";
import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;
const tableCodeRegex = /^[A-Z0-9-]{2,12}$/;

export const tableInputSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .refine(
      (value) => tableCodeRegex.test(value),
      "Use 2–12 letters, numbers, or hyphens for the table code."
    ),
  name: z
    .string()
    .trim()
    .max(80, "Table name must be at most 80 characters")
    .optional()
    .or(z.literal("")),
  capacity: z
    .number({ message: "Capacity must be a number." })
    .int("Capacity must be a whole number.")
    .min(1, "Capacity must be at least 1."),
  status: z.nativeEnum(TableStatus),
  isActive: z.boolean(),
});

export const tableIdSchema = z.object({
  tableId: z.string().trim().regex(objectIdRegex, "Invalid table ID."),
});

export const tableActiveSchema = tableIdSchema.extend({
  isActive: z.boolean(),
});

export type TableInput = z.infer<typeof tableInputSchema>;
