"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Layers,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  createMenuItemAction,
  deleteMenuItemAction,
  toggleMenuItemAvailabilityAction,
  updateMenuItemAction,
} from "@/app/actions/menu";
import { VariantsManager } from "@/components/admin/variants-manager";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/utils";
import { APPROVED_IMAGE_HOSTS } from "@/lib/image-hosts";
import {
  menuItemSchema,
  slugify,
  type MenuItemInput,
} from "@/lib/validations/menu";
import type { AdminCategoryRow, AdminMenuItemRow } from "@/types/menu";

interface MenuItemsManagerProps {
  categories: AdminCategoryRow[];
  items: AdminMenuItemRow[];
  initialAvailability?: string;
  dbError?: boolean;
}

export function MenuItemsManager({
  categories,
  items,
  initialAvailability = "all",
  dbError = false,
}: MenuItemsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState(
    initialAvailability === "available" || initialAvailability === "unavailable"
      ? initialAvailability
      : "all"
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<AdminMenuItemRow | null>(null);
  const [variantItemId, setVariantItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const activeVariantItem = useMemo(
    () => items.find((i) => i.id === variantItemId) ?? null,
    [items, variantItemId]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q);
      const matchesCategory =
        categoryFilter === "all" || item.categoryId === categoryFilter;
      const isAvail = item.isAvailable && !item.isSoldOut;
      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && isAvail) ||
        (availabilityFilter === "unavailable" && !isAvail);
      return matchesSearch && matchesCategory && matchesAvailability;
    });
  }, [items, searchQuery, categoryFilter, availabilityFilter]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MenuItemInput>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      categoryId: categories[0]?.id ?? "",
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      basePrice: 0,
      isAvailable: true,
      isSoldOut: false,
      isFeatured: false,
      sortOrder: 0,
    },
  });

  const slugValue = watch("slug");
  const imageUrl = watch("imageUrl");

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  function clearSelectedImage() {
    setImageFile(null);
    setImagePreviewUrl(null);
    setUploadProgress(0);
    setUploadError(null);
  }

  function openCreateForm() {
    clearSelectedImage();
    setFeedback(null);
    setEditingItem(null);
    reset({
      categoryId: categories[0]?.id ?? "",
      name: "",
      slug: "",
      description: "",
      imageUrl: "/images/dish-placeholder.svg",
      basePrice: 0,
      isAvailable: true,
      isSoldOut: false,
      isFeatured: false,
      sortOrder: items.length,
    });
    setIsFormOpen(true);
  }

  function openEditForm(item: AdminMenuItemRow) {
    clearSelectedImage();
    setFeedback(null);
    setEditingItem(item);
    reset({
      categoryId: item.categoryId,
      name: item.name,
      slug: item.slug,
      description: item.description ?? "",
      imageUrl: item.imageUrl ?? "",
      basePrice: item.basePrice,
      isAvailable: item.isAvailable,
      isSoldOut: item.isSoldOut,
      isFeatured: item.isFeatured,
      sortOrder: item.sortOrder,
    });
    setIsFormOpen(true);
  }

  function handleImageSelection(file?: File) {
    setUploadError(null);
    setUploadProgress(0);
    setImageFile(null);
    setImagePreviewUrl(null);
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setUploadError("Choose an image smaller than 5 MB.");
      return;
    }

    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  }

  function uploadSelectedImage() {
    if (!imageFile || isUploading) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadProgress(0);

    const body = new FormData();
    body.append("file", imageFile);

    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/upload/menu-image");
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        setUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    request.addEventListener("load", () => {
      setIsUploading(false);
      if (request.status < 200 || request.status >= 300) {
        setUploadError(
          request.status === 401 || request.status === 403
            ? "You are not authorized to upload images."
            : "Image upload failed. Please try again."
        );
        return;
      }

      try {
        const response = JSON.parse(request.responseText) as {
          success?: boolean;
          data?: { secure_url?: string };
        };
        const secureUrl = response.data?.secure_url;
        const parsedUrl = secureUrl ? new URL(secureUrl) : null;
        if (
          !response.success ||
          !parsedUrl ||
          parsedUrl.protocol !== "https:" ||
          !APPROVED_IMAGE_HOSTS.includes(parsedUrl.hostname)
        ) {
          setUploadError("Image upload returned an invalid image URL.");
          return;
        }

        setValue("imageUrl", parsedUrl.toString(), { shouldValidate: true });
        setImageFile(null);
        setImagePreviewUrl(null);
        setUploadProgress(100);
      } catch {
        setUploadError("Image upload failed. Please try again.");
      }
    });
    request.addEventListener("error", () => {
      setIsUploading(false);
      setUploadError("Image upload failed. Check your connection and retry.");
    });
    request.addEventListener("abort", () => {
      setIsUploading(false);
      setUploadError("Image upload was cancelled. Please retry.");
    });
    request.send(body);
  }

  function onSubmit(values: MenuItemInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = editingItem
        ? await updateMenuItemAction(editingItem.id, values)
        : await createMenuItemAction(values);

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        setIsFormOpen(false);
        setEditingItem(null);
        router.refresh();
      }
    });
  }

  function handleToggleAvailability(item: AdminMenuItemRow) {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleMenuItemAvailabilityAction(
        item.id,
        !item.isAvailable
      );
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
      if (result.success) {
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteMenuItemAction(id);
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
      setConfirmDeleteId(null);
      if (variantItemId === id) {
        setVariantItemId(null);
      }
      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Menu Items & Variants
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create dishes in BDT, toggle availability, feature items on the
            homepage, and manage size/portion variants.
          </p>
        </div>
        <Button
          onClick={openCreateForm}
          size="sm"
          disabled={categories.length === 0}
        >
          <Plus className="h-4 w-4" />
          New Menu Item
        </Button>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Unable to load menu items from MongoDB. Check `DATABASE_URL` in
            `.env`.
          </span>
        </div>
      )}

      {categories.length === 0 && !dbError && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-foreground">
            Create at least one menu category before adding menu items.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/categories">Create Category</Link>
          </Button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            feedback.type === "success"
              ? "border-border bg-secondary text-secondary-foreground"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Create / Edit Item Form */}
      {isFormOpen && (
        <Card className="border-primary/30 shadow-md">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>
                {editingItem ? "Edit Menu Item" : "Create Menu Item"}
              </CardTitle>
              <CardDescription>
                All prices are stored in BDT on the server.
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingItem(null);
              }}
              aria-label="Close form"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="item-name"
                    className="block text-sm font-medium"
                  >
                    Item Name
                  </label>
                  <input
                    id="item-name"
                    type="text"
                    placeholder="e.g. House Kacchi Biryani"
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("name", {
                      onChange: (e) => {
                        if (!editingItem && !slugValue) {
                          setValue("slug", slugify(e.target.value), {
                            shouldValidate: true,
                          });
                        }
                      },
                    })}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="item-slug"
                    className="block text-sm font-medium"
                  >
                    Unique Slug
                  </label>
                  <input
                    id="item-slug"
                    type="text"
                    placeholder="e.g. house-kacchi-biryani"
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("slug")}
                  />
                  {errors.slug && (
                    <p className="text-xs text-destructive">
                      {errors.slug.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="item-category"
                    className="block text-sm font-medium"
                  >
                    Category
                  </label>
                  <select
                    id="item-category"
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("categoryId")}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="text-xs text-destructive">
                      {errors.categoryId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="item-price"
                    className="block text-sm font-medium"
                  >
                    Base Price (BDT)
                  </label>
                  <input
                    id="item-price"
                    type="number"
                    min={0}
                    step="1"
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("basePrice", { valueAsNumber: true })}
                  />
                  {errors.basePrice && (
                    <p className="text-xs text-destructive">
                      {errors.basePrice.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="item-order"
                    className="block text-sm font-medium"
                  >
                    Display Order
                  </label>
                  <input
                    id="item-order"
                    type="number"
                    min={0}
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("sortOrder", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="item-image-file"
                  className="block text-sm font-medium"
                >
                  Menu Image (Optional)
                </label>
                <input
                  id="item-image-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isUploading || isPending}
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onChange={(event) =>
                    handleImageSelection(event.target.files?.[0])
                  }
                />
                <p className="text-xs text-muted-foreground">
                  JPEG, PNG, or WebP. Maximum file size: 5 MB.
                </p>
                {(imagePreviewUrl || imageUrl) && (
                  <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                    <Image
                      src={
                        imagePreviewUrl ||
                        imageUrl ||
                        "/images/dish-placeholder.svg"
                      }
                      alt="Menu item preview"
                      width={96}
                      height={96}
                      unoptimized
                      className="h-24 w-24 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1 text-xs text-muted-foreground">
                      <p className="break-all">
                        {imageFile?.name ?? "Current menu image"}
                      </p>
                      {imageFile && (
                        <>
                          <p className="mt-1">
                            Upload this image before saving the menu item.
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            className="mt-2"
                            onClick={uploadSelectedImage}
                            disabled={isUploading || isPending}
                          >
                            {isUploading && (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            {isUploading
                              ? `Uploading ${uploadProgress}%`
                              : "Upload Image"}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
                {isUploading && (
                  <progress
                    aria-label="Image upload progress"
                    value={uploadProgress}
                    max={100}
                    className="h-2 w-full accent-primary"
                  />
                )}
                {uploadError && (
                  <p role="alert" className="text-xs text-destructive">
                    {uploadError}
                  </p>
                )}
                {errors.imageUrl && (
                  <p className="text-xs text-destructive">
                    {errors.imageUrl.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="item-desc"
                  className="block text-sm font-medium"
                >
                  Description (Optional)
                </label>
                <textarea
                  id="item-desc"
                  rows={2}
                  placeholder="Describe ingredients, preparation, or spice level..."
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("description")}
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-sm font-medium">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    {...register("isAvailable")}
                  />
                  Available on Menu
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    {...register("isSoldOut")}
                  />
                  Mark as Sold Out
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    {...register("isFeatured")}
                  />
                  Featured on Homepage
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsFormOpen(false);
                    setEditingItem(null);
                  }}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending || isUploading || Boolean(imageFile)}
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingItem ? "Save Changes" : "Create Item"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Variants Panel */}
      {activeVariantItem && (
        <VariantsManager
          item={activeVariantItem}
          onClose={() => setVariantItemId(null)}
        />
      )}

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid gap-3 pt-6 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item name..."
              aria-label="Search menu items"
              className="flex h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All Availability</option>
            <option value="available">Available Only</option>
            <option value="unavailable">Unavailable / Sold Out</option>
          </select>
        </CardContent>
      </Card>

      {/* Items Table */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <UtensilsCrossed className="h-9 w-9 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">No menu items found</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {items.length === 0
                ? "Add your first dish to start building the DineDesk menu."
                : "No items match your current search or filter criteria."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Variants</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-foreground">
                          {item.name}
                        </p>
                        {item.isFeatured && (
                          <span
                            title="Featured on Homepage"
                            className="inline-flex items-center gap-1 rounded-md bg-accent/20 px-1.5 py-0.5 text-[11px] font-semibold text-foreground"
                          >
                            <Star className="h-3 w-3 fill-accent text-accent" />
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        {item.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {item.categoryName}
                    </td>
                    <td className="px-4 py-3.5 font-semibold">
                      {formatBdt(item.basePrice)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Button
                        size="sm"
                        variant={
                          variantItemId === item.id ? "default" : "outline"
                        }
                        onClick={() =>
                          setVariantItemId(
                            variantItemId === item.id ? null : item.id
                          )
                        }
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {item.variants.length}{" "}
                        {item.variants.length === 1 ? "Variant" : "Variants"}
                      </Button>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          size="sm"
                          variant={item.isAvailable ? "secondary" : "outline"}
                          disabled={isPending}
                          onClick={() => handleToggleAvailability(item)}
                        >
                          {item.isAvailable ? "Available" : "Hidden"}
                        </Button>
                        {item.isSoldOut && (
                          <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                            Sold Out
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-xs text-destructive">
                            Delete?
                          </span>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isPending}
                            onClick={() => handleDelete(item.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditForm(item)}
                            aria-label={`Edit ${item.name}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
