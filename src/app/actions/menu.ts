"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import {
  categorySchema,
  menuItemSchema,
  menuVariantSchema,
  type CategoryInput,
  type MenuItemInput,
  type MenuVariantInput,
} from "@/lib/validations/menu";

export interface ActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

function revalidateMenuRoutes() {
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/menu-items");
  revalidatePath("/");
  revalidatePath("/menu");
}

function handlePrismaError(error: unknown, fallback: string): ActionResult {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return {
        success: false,
        message: "A record with this unique slug already exists.",
      };
    }
    if (error.code === "P2025") {
      return {
        success: false,
        message: "The requested record was not found.",
      };
    }
  }
  if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
    return { success: false, message: error.message };
  }
  console.error(fallback, error);
  return { success: false, message: fallback };
}

// ============================================================================
// Category Actions
// ============================================================================

export async function createCategoryAction(
  input: CategoryInput
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid category data.",
      };
    }

    const data = parsed.data;
    await prisma.menuCategory.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
    });

    revalidateMenuRoutes();
    return { success: true, message: "Category created successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to create category.");
  }
}

export async function updateCategoryAction(
  id: string,
  input: CategoryInput
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid category ID." };
    }

    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid category data.",
      };
    }

    const existing = await prisma.menuCategory.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "Category not found." };
    }

    const data = parsed.data;
    await prisma.menuCategory.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      },
    });

    revalidateMenuRoutes();
    return { success: true, message: "Category updated successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to update category.");
  }
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid category ID." };
    }

    const category = await prisma.menuCategory.findUnique({
      where: { id },
      include: { _count: { select: { items: true } } },
    });

    if (!category) {
      return { success: false, message: "Category not found." };
    }

    if (category._count.items > 0) {
      return {
        success: false,
        message:
          "Cannot delete a category that still contains menu items. Reassign or delete those items first.",
      };
    }

    await prisma.menuCategory.delete({ where: { id } });
    revalidateMenuRoutes();
    return { success: true, message: "Category deleted successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to delete category.");
  }
}

// ============================================================================
// Menu Item Actions
// ============================================================================

export async function createMenuItemAction(
  input: MenuItemInput
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const parsed = menuItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid menu item data.",
      };
    }

    const data = parsed.data;
    const category = await prisma.menuCategory.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!category) {
      return { success: false, message: "Selected category does not exist." };
    }

    await prisma.menuItem.create({
      data: {
        categoryId: data.categoryId,
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        basePrice: data.basePrice,
        isAvailable: data.isAvailable,
        isSoldOut: data.isSoldOut,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
      },
    });

    revalidateMenuRoutes();
    return { success: true, message: "Menu item created successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to create menu item.");
  }
}

export async function updateMenuItemAction(
  id: string,
  input: MenuItemInput
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid menu item ID." };
    }

    const parsed = menuItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid menu item data.",
      };
    }

    const existing = await prisma.menuItem.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "Menu item not found." };
    }

    const data = parsed.data;
    const category = await prisma.menuCategory.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });
    if (!category) {
      return { success: false, message: "Selected category does not exist." };
    }

    await prisma.menuItem.update({
      where: { id },
      data: {
        categoryId: data.categoryId,
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        imageUrl: data.imageUrl || null,
        basePrice: data.basePrice,
        isAvailable: data.isAvailable,
        isSoldOut: data.isSoldOut,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
      },
    });

    revalidateMenuRoutes();
    return { success: true, message: "Menu item updated successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to update menu item.");
  }
}

export async function toggleMenuItemAvailabilityAction(
  id: string,
  isAvailable: boolean
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid menu item ID." };
    }

    await prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
    });

    revalidateMenuRoutes();
    return {
      success: true,
      message: `Menu item marked as ${isAvailable ? "available" : "unavailable"}.`,
    };
  } catch (error) {
    return handlePrismaError(error, "Failed to toggle item availability.");
  }
}

export async function deleteMenuItemAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid menu item ID." };
    }

    const existing = await prisma.menuItem.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "Menu item not found." };
    }

    await prisma.menuItem.delete({ where: { id } });
    revalidateMenuRoutes();
    return { success: true, message: "Menu item deleted successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to delete menu item.");
  }
}

// ============================================================================
// Menu Variant Actions
// ============================================================================

export async function createMenuVariantAction(
  input: MenuVariantInput
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const parsed = menuVariantSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid variant data.",
      };
    }

    const data = parsed.data;
    const item = await prisma.menuItem.findUnique({
      where: { id: data.menuItemId },
      select: { id: true },
    });
    if (!item) {
      return { success: false, message: "Parent menu item not found." };
    }

    await prisma.menuVariant.create({
      data: {
        menuItemId: data.menuItemId,
        name: data.name,
        price: data.price,
        isAvailable: data.isAvailable,
        isSoldOut: data.isSoldOut,
        sortOrder: data.sortOrder,
      },
    });

    revalidateMenuRoutes();
    return { success: true, message: "Variant added successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to add variant.");
  }
}

export async function updateMenuVariantAction(
  id: string,
  input: MenuVariantInput
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid variant ID." };
    }

    const parsed = menuVariantSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid variant data.",
      };
    }

    const data = parsed.data;
    await prisma.menuVariant.update({
      where: { id },
      data: {
        name: data.name,
        price: data.price,
        isAvailable: data.isAvailable,
        isSoldOut: data.isSoldOut,
        sortOrder: data.sortOrder,
      },
    });

    revalidateMenuRoutes();
    return { success: true, message: "Variant updated successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to update variant.");
  }
}

export async function toggleMenuVariantAvailabilityAction(
  id: string,
  isAvailable: boolean
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid variant ID." };
    }

    await prisma.menuVariant.update({
      where: { id },
      data: { isAvailable },
    });

    revalidateMenuRoutes();
    return {
      success: true,
      message: `Variant ${isAvailable ? "activated" : "deactivated"}.`,
    };
  } catch (error) {
    return handlePrismaError(error, "Failed to update variant status.");
  }
}

export async function deleteMenuVariantAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminAction();
    if (!OBJECT_ID_REGEX.test(id)) {
      return { success: false, message: "Invalid variant ID." };
    }

    await prisma.menuVariant.delete({ where: { id } });
    revalidateMenuRoutes();
    return { success: true, message: "Variant deleted successfully." };
  } catch (error) {
    return handlePrismaError(error, "Failed to delete variant.");
  }
}
