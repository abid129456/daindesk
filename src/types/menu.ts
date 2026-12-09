export interface PublicMenuVariant {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  isSoldOut: boolean;
  sortOrder: number;
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  itemCount: number;
}

export interface PublicMenuItem {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  basePrice: number;
  isAvailable: boolean;
  isSoldOut: boolean;
  isFeatured: boolean;
  sortOrder: number;
  variants: PublicMenuVariant[];
}

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  itemCount: number;
  updatedAt: string;
}

export interface AdminMenuVariantRow {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  isAvailable: boolean;
  isSoldOut: boolean;
  sortOrder: number;
}

export interface AdminMenuItemRow {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  basePrice: number;
  isAvailable: boolean;
  isSoldOut: boolean;
  isFeatured: boolean;
  sortOrder: number;
  updatedAt: string;
  variants: AdminMenuVariantRow[];
}
