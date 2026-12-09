import { prisma } from "@/lib/prisma";
import type { PublicMenuCategory, PublicMenuItem } from "@/types/menu";

export interface PublicMenuResult {
  categories: PublicMenuCategory[];
  items: PublicMenuItem[];
  dbError: boolean;
}

export async function getPublicMenuData(): Promise<PublicMenuResult> {
  try {
    const [categories, items] = await Promise.all([
      prisma.menuCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: {
              items: {
                where: { isAvailable: true },
              },
            },
          },
        },
      }),
      prisma.menuItem.findMany({
        where: {
          isAvailable: true,
          category: { isActive: true },
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          variants: {
            where: { isAvailable: true },
            orderBy: [{ sortOrder: "asc" }, { price: "asc" }],
          },
        },
      }),
    ]);

    return {
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        itemCount: cat._count.items,
      })),
      items: items.map((item) => ({
        id: item.id,
        categoryId: item.category.id,
        categorySlug: item.category.slug,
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
        variants: item.variants.map((variant) => ({
          id: variant.id,
          name: variant.name,
          price: variant.price,
          isAvailable: variant.isAvailable,
          isSoldOut: variant.isSoldOut,
          sortOrder: variant.sortOrder,
        })),
      })),
      dbError: false,
    };
  } catch (error) {
    console.error("Failed to fetch public menu data:", error);
    return {
      categories: [],
      items: [],
      dbError: true,
    };
  }
}

export async function getPublicFeaturedMenu(limit = 4): Promise<{
  categories: PublicMenuCategory[];
  featuredItems: PublicMenuItem[];
  dbError: boolean;
}> {
  try {
    const [categories, items] = await Promise.all([
      prisma.menuCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 4,
        include: {
          _count: {
            select: {
              items: {
                where: { isAvailable: true },
              },
            },
          },
        },
      }),
      prisma.menuItem.findMany({
        where: {
          isFeatured: true,
          isAvailable: true,
          category: { isActive: true },
        },
        orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
        take: limit,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          variants: {
            where: { isAvailable: true },
            orderBy: [{ sortOrder: "asc" }, { price: "asc" }],
          },
        },
      }),
    ]);

    return {
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        itemCount: cat._count.items,
      })),
      featuredItems: items.map((item) => ({
        id: item.id,
        categoryId: item.category.id,
        categorySlug: item.category.slug,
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
        variants: item.variants.map((variant) => ({
          id: variant.id,
          name: variant.name,
          price: variant.price,
          isAvailable: variant.isAvailable,
          isSoldOut: variant.isSoldOut,
          sortOrder: variant.sortOrder,
        })),
      })),
      dbError: false,
    };
  } catch (error) {
    console.error("Failed to fetch featured menu data:", error);
    return {
      categories: [],
      featuredItems: [],
      dbError: true,
    };
  }
}
