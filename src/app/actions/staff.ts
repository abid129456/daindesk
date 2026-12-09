"use server";

import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import {
  createChefSchema,
  type CreateChefInput,
  resetStaffPasswordSchema,
  staffActiveSchema,
  updateStaffSchema,
  type ResetStaffPasswordInput,
  type StaffActiveInput,
  type UpdateStaffInput,
} from "@/lib/validations/staff";

export interface CreateChefResult {
  success: boolean;
  message: string;
}

export interface StaffMutationResult {
  success: boolean;
  message: string;
}

/**
 * Admin-only Server Action to create a new CHEF account.
 * Hardcodes role = CHEF and isActive = true on the server.
 * Never returns passwordHash.
 */
export async function createChefAccountAction(
  input: CreateChefInput
): Promise<CreateChefResult> {
  try {
    await requireAdminAction();

    const parsed = createChefSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message:
          parsed.error.issues[0]?.message ?? "Please check the form fields.",
      };
    }

    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        message: "A staff account with this email already exists.",
      };
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: UserRole.CHEF,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    revalidatePath("/admin/staff");

    return {
      success: true,
      message: `Chef account created for ${email}.`,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "A staff account with this email already exists.",
      };
    }
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: error.message };
    }
    console.error("Failed to create Chef account:", error);
    return {
      success: false,
      message: "Unable to create Chef account right now. Please try again.",
    };
  }
}

export async function updateStaffAccountAction(
  input: UpdateStaffInput
): Promise<StaffMutationResult> {
  try {
    await requireAdminAction();
    const parsed = updateStaffSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid staff details." };
    }

    await prisma.user.update({
      where: { id: parsed.data.staffId },
      data: { name: parsed.data.name, email: parsed.data.email },
    });
    revalidatePath("/admin/staff");
    return { success: true, message: "Staff information updated. The account must sign in again." };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, message: "A staff account with this email already exists." };
    }
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: "ADMIN access is required." };
    }
    console.error("Failed to update staff account:", error);
    return { success: false, message: "Unable to update staff information. Please try again." };
  }
}

export async function setStaffActiveAction(
  input: StaffActiveInput
): Promise<StaffMutationResult> {
  try {
    const admin = await requireAdminAction();
    const parsed = staffActiveSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid staff update." };
    }

    const target = await prisma.user.findUnique({
      where: { id: parsed.data.staffId },
      select: { id: true, role: true, isActive: true },
    });
    if (!target) return { success: false, message: "Staff account not found." };
    if (target.role !== UserRole.CHEF) {
      return { success: false, message: "ADMIN accounts cannot be activated or deactivated here." };
    }
    if (admin.id === target.id && !parsed.data.isActive) {
      return { success: false, message: "You cannot deactivate your own account." };
    }

    const updated = await prisma.user.updateMany({
      where: { id: target.id, role: UserRole.CHEF, isActive: target.isActive },
      data: { isActive: parsed.data.isActive },
    });
    if (updated.count !== 1) {
      return { success: false, message: "This account changed. Refresh the staff list and try again." };
    }

    revalidatePath("/admin/staff");
    return {
      success: true,
      message: parsed.data.isActive ? "Staff account activated." : "Staff account deactivated.",
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: "ADMIN access is required." };
    }
    console.error("Failed to update staff status:", error);
    return { success: false, message: "Unable to update staff status. Please try again." };
  }
}

export async function resetStaffPasswordAction(
  input: ResetStaffPasswordInput
): Promise<StaffMutationResult> {
  try {
    await requireAdminAction();
    const parsed = resetStaffPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid password." };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const updated = await prisma.user.updateMany({
      where: { id: parsed.data.staffId },
      data: { passwordHash },
    });
    if (updated.count !== 1) return { success: false, message: "Staff account not found." };

    revalidatePath("/admin/staff");
    return { success: true, message: "Password reset. The staff member must sign in again." };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: "ADMIN access is required." };
    }
    console.error("Failed to reset staff password:", error);
    return { success: false, message: "Unable to reset the password. Please try again." };
  }
}
