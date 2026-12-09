import { z } from "zod";
import { isAllowedImageUrl } from "@/lib/image-hosts";

const objectIdRegex = /^[a-f\d]{24}$/i;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(80, "Category name must be at most 80 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(80, "Slug must be at most 80 characters")
    .regex(slugRegex, "Slug must contain only lowercase letters, numbers, and hyphens"),
  description: z
    .string()
    .trim()
    .max(300, "Description must be at most 300 characters")
    .optional()
    .or(z.literal("")),
  sortOrder: z
    .number({ message: "Display order must be a number" })
    .int("Display order must be a whole number")
    .min(0, "Display order cannot be negative")
    .max(9999),
  isActive: z.boolean(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export const menuItemSchema = z.object({
  categoryId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Please select a valid category"),
  name: z
    .string()
    .trim()
    .min(2, "Item name must be at least 2 characters")
    .max(120, "Item name must be at most 120 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(120, "Slug must be at most 120 characters")
    .regex(slugRegex, "Slug must contain only lowercase letters, numbers, and hyphens"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional()
    .or(z.literal("")),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (val) => isAllowedImageUrl(val),
      "Image URL must be a local path (/images/...) or an approved HTTPS image host"
    )
    .optional()
    .or(z.literal("")),
  basePrice: z
    .number({ message: "Price must be a number" })
    .min(0, "Price cannot be negative")
    .max(1000000, "Price is too high"),
  isAvailable: z.boolean(),
  isSoldOut: z.boolean(),
  isFeatured: z.boolean(),
  sortOrder: z
    .number({ message: "Display order must be a number" })
    .int("Display order must be a whole number")
    .min(0, "Display order cannot be negative")
    .max(9999),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;

export const menuVariantSchema = z.object({
  menuItemId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid menu item reference"),
  name: z
    .string()
    .trim()
    .min(1, "Variant name is required")
    .max(60, "Variant name must be at most 60 characters"),
  price: z
    .number({ message: "Variant price must be a number" })
    .min(0, "Variant price cannot be negative")
    .max(1000000, "Variant price is too high"),
  isAvailable: z.boolean(),
  isSoldOut: z.boolean(),
  sortOrder: z
    .number({ message: "Display order must be a number" })
    .int("Display order must be a whole number")
    .min(0, "Display order cannot be negative")
    .max(9999),
});

export type MenuVariantInput = z.infer<typeof menuVariantSchema>;
