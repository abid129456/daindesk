import { CategoriesManager } from "@/components/admin/categories-manager";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import type { AdminCategoryRow } from "@/types/menu";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin();

  let categories: AdminCategoryRow[] = [];
  let dbError = false;

  try {
    const rows = await prisma.menuCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: { items: true },
        },
      },
    });

    categories = rows.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      itemCount: cat._count.items,
      updatedAt: cat.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to fetch admin categories:", error);
    dbError = true;
  }

  return <CategoriesManager categories={categories} dbError={dbError} />;
}
