import { MenuItemsManager } from "@/components/admin/menu-items-manager";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import type { AdminCategoryRow, AdminMenuItemRow } from "@/types/menu";

export const dynamic = "force-dynamic";

interface AdminMenuItemsPageProps {
  searchParams: Promise<{ availability?: string }>;
}

export default async function AdminMenuItemsPage({
  searchParams,
}: AdminMenuItemsPageProps) {
  await requireAdmin();
  const { availability } = await searchParams;

  let categories: AdminCategoryRow[] = [];
  let items: AdminMenuItemRow[] = [];
  let dbError = false;

  try {
    const [catRows, itemRows] = await Promise.all([
      prisma.menuCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: { _count: { select: { items: true } } },
      }),
      prisma.menuItem.findMany({
        orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
        include: {
          category: { select: { name: true } },
          variants: { orderBy: [{ sortOrder: "asc" }, { price: "asc" }] },
        },
      }),
    ]);

    categories = catRows.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      itemCount: cat._count.items,
      updatedAt: cat.updatedAt.toISOString(),
    }));

    items = itemRows.map((item) => ({
      id: item.id,
      categoryId: item.categoryId,
      categoryName: item.category.name,
      name: item.name,
      slug: item.slug,
      description: item.description,
      imageUrl: item.imageUrl,
      basePrice: item.basePrice,
      isAvailable: item.isAvailable,
      isSoldOut: item.isSoldOut,
      isFeatured: item.isFeatured,
      sortOrder: item.sortOrder,
      updatedAt: item.updatedAt.toISOString(),
      variants: item.variants.map((v) => ({
        id: v.id,
        menuItemId: v.menuItemId,
        name: v.name,
        price: v.price,
        isAvailable: v.isAvailable,
        isSoldOut: v.isSoldOut,
        sortOrder: v.sortOrder,
      })),
    }));
  } catch (error) {
    console.error("Failed to fetch admin menu items:", error);
    dbError = true;
  }

  return (
    <MenuItemsManager
      categories={categories}
      items={items}
      initialAvailability={availability}
      dbError={dbError}
    />
  );
}
