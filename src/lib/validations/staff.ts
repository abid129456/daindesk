import { z } from "zod";

export const createChefSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be at most 80 characters"),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email("Please enter a valid email address")
      .transform((val) => val.toLowerCase()),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password must be at most 100 characters"),
    confirmPassword: z
      .string()
      .min(1, "Please confirm the password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type CreateChefInput = z.infer<typeof createChefSchema>;

const staffId = z.string().trim().regex(/^[a-f\d]{24}$/i, "Invalid staff account.");

export const updateStaffSchema = z.object({
  staffId,
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
});

export const staffActiveSchema = z.object({
  staffId,
  isActive: z.boolean(),
});

export const resetStaffPasswordSchema = z.object({
  staffId,
  password: z.string().min(12, "Password must be at least 12 characters").max(100),
  confirmPassword: z.string().min(1),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
export type StaffActiveInput = z.infer<typeof staffActiveSchema>;
export type ResetStaffPasswordInput = z.infer<typeof resetStaffPasswordSchema>;
