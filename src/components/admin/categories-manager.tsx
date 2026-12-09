"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FolderTree,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/actions/menu";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  categorySchema,
  slugify,
  type CategoryInput,
} from "@/lib/validations/menu";
import type { AdminCategoryRow } from "@/types/menu";

interface CategoriesManagerProps {
  categories: AdminCategoryRow[];
  dbError?: boolean;
}

export function CategoriesManager({
  categories,
  dbError = false,
}: CategoriesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editingCategory, setEditingCategory] =
    useState<AdminCategoryRow | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  const slugValue = watch("slug");

  function openCreateForm() {
    setFeedback(null);
    setEditingCategory(null);
    reset({
      name: "",
      slug: "",
      description: "",
      sortOrder: categories.length,
      isActive: true,
    });
    setIsFormOpen(true);
  }

  function openEditForm(cat: AdminCategoryRow) {
    setFeedback(null);
    setEditingCategory(cat);
    reset({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
    });
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingCategory(null);
  }

  function onSubmit(values: CategoryInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = editingCategory
        ? await updateCategoryAction(editingCategory.id, values)
        : await createCategoryAction(values);

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        closeForm();
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    setFeedback(null);
    startTransition(async () => {
      const result = await deleteCategoryAction(id);
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
      setConfirmDeleteId(null);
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
            Menu Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize dishes into categories with display order and active
            visibility.
          </p>
        </div>
        <Button onClick={openCreateForm} size="sm">
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Unable to load categories from MongoDB. Check `DATABASE_URL` in
            `.env`.
          </span>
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

      {/* Create / Edit Form */}
      {isFormOpen && (
        <Card className="border-primary/30 shadow-md">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>
                {editingCategory ? "Edit Category" : "Create Category"}
              </CardTitle>
              <CardDescription>
                Slugs must be unique and lowercase (e.g. `starters`,
                `signature-mains`).
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={closeForm}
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
                    htmlFor="cat-name"
                    className="block text-sm font-medium"
                  >
                    Category Name
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    placeholder="e.g. Signature Mains"
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("name", {
                      onChange: (e) => {
                        if (!editingCategory && !slugValue) {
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
                    htmlFor="cat-slug"
                    className="block text-sm font-medium"
                  >
                    Unique Slug
                  </label>
                  <input
                    id="cat-slug"
                    type="text"
                    placeholder="e.g. signature-mains"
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

              <div className="space-y-1.5">
                <label htmlFor="cat-desc" className="block text-sm font-medium">
                  Description (Optional)
                </label>
                <textarea
                  id="cat-desc"
                  rows={2}
                  placeholder="Short description shown on the public menu..."
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="cat-order"
                    className="block text-sm font-medium"
                  >
                    Display Order
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    min={0}
                    className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("sortOrder", { valueAsNumber: true })}
                  />
                  {errors.sortOrder && (
                    <p className="text-xs text-destructive">
                      {errors.sortOrder.message}
                    </p>
                  )}
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-border accent-primary"
                      {...register("isActive")}
                    />
                    Active (visible on public menu)
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingCategory ? "Save Changes" : "Create Category"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Categories List */}
      {categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FolderTree className="h-9 w-9 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">No categories yet</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Create your first menu category to organize dishes and make them
              available on the public menu.
            </p>
            <Button onClick={openCreateForm} size="sm" className="mt-5">
              <Plus className="h-4 w-4" />
              Create First Category
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Slug</th>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-foreground">
                        {cat.name}
                      </p>
                      {cat.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {cat.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3.5">{cat.sortOrder}</td>
                    <td className="px-4 py-3.5">{cat.itemCount}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          cat.isActive
                            ? "bg-secondary text-secondary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {confirmDeleteId === cat.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-xs text-destructive">
                            Delete?
                          </span>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isPending}
                            onClick={() => handleDelete(cat.id)}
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
                            onClick={() => openEditForm(cat)}
                            aria-label={`Edit ${cat.name}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            aria-label={`Delete ${cat.name}`}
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
