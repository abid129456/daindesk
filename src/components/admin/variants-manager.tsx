"use client";

import { useState, useTransition } from "react";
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
  Trash2,
  X,
} from "lucide-react";
import {
  createMenuVariantAction,
  deleteMenuVariantAction,
  toggleMenuVariantAvailabilityAction,
  updateMenuVariantAction,
} from "@/app/actions/menu";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/utils";
import {
  menuVariantSchema,
  type MenuVariantInput,
} from "@/lib/validations/menu";
import type { AdminMenuItemRow, AdminMenuVariantRow } from "@/types/menu";

interface VariantsManagerProps {
  item: AdminMenuItemRow;
  onClose: () => void;
}

export function VariantsManager({ item, onClose }: VariantsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editingVariant, setEditingVariant] =
    useState<AdminMenuVariantRow | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MenuVariantInput>({
    resolver: zodResolver(menuVariantSchema),
    defaultValues: {
      menuItemId: item.id,
      name: "",
      price: item.basePrice,
      isAvailable: true,
      isSoldOut: false,
      sortOrder: item.variants.length,
    },
  });

  function startEdit(variant: AdminMenuVariantRow) {
    setFeedback(null);
    setEditingVariant(variant);
    reset({
      menuItemId: item.id,
      name: variant.name,
      price: variant.price,
      isAvailable: variant.isAvailable,
      isSoldOut: variant.isSoldOut,
      sortOrder: variant.sortOrder,
    });
  }

  function resetToCreate() {
    setEditingVariant(null);
    reset({
      menuItemId: item.id,
      name: "",
      price: item.basePrice,
      isAvailable: true,
      isSoldOut: false,
      sortOrder: item.variants.length,
    });
  }

  function onSubmit(values: MenuVariantInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = editingVariant
        ? await updateMenuVariantAction(editingVariant.id, values)
        : await createMenuVariantAction(values);

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        resetToCreate();
        router.refresh();
      }
    });
  }

  function handleToggle(variant: AdminMenuVariantRow) {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleMenuVariantAvailabilityAction(
        variant.id,
        !variant.isAvailable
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
      const result = await deleteMenuVariantAction(id);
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
    <Card className="border-primary/40 shadow-md">
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Layers className="h-3.5 w-3.5" />
            Variant Management
          </div>
          <CardTitle className="mt-1">{item.name}</CardTitle>
          <CardDescription>
            Base price: {formatBdt(item.basePrice)}. Add sizes or portions (e.g.
            Small, Medium, Large).
          </CardDescription>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close variants panel"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted"
        >
          <X className="h-5 w-5" />
        </button>
      </CardHeader>

      <CardContent className="space-y-6">
        {feedback && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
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

        {/* Variant Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-xl border border-border bg-muted/30 p-4"
        >
          <input type="hidden" {...register("menuItemId")} />
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {editingVariant ? "Edit Variant" : "Add New Variant"}
            </h3>
            {editingVariant && (
              <button
                type="button"
                onClick={resetToCreate}
                className="text-xs font-medium text-primary hover:underline"
              >
                Switch to Add New
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="var-name" className="block text-xs font-medium">
                Variant Name
              </label>
              <input
                id="var-name"
                type="text"
                placeholder="e.g. Large"
                className="flex h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="var-price" className="block text-xs font-medium">
                Price (BDT)
              </label>
              <input
                id="var-price"
                type="number"
                step="1"
                min={0}
                className="flex h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("price", { valueAsNumber: true })}
              />
              {errors.price && (
                <p className="text-xs text-destructive">
                  {errors.price.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="var-order" className="block text-xs font-medium">
                Sort Order
              </label>
              <input
                id="var-order"
                type="number"
                min={0}
                className="flex h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("sortOrder", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  {...register("isAvailable")}
                />
                Active
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  {...register("isSoldOut")}
                />
                Sold Out
              </label>
            </div>

            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editingVariant ? "Update Variant" : "Add Variant"}
            </Button>
          </div>
        </form>

        {/* Existing Variants */}
        {item.variants.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No variants added yet. Customers will see the base price (
            {formatBdt(item.basePrice)}).
          </p>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border">
            {item.variants.map((variant) => (
              <div
                key={variant.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {variant.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatBdt(variant.price)} • Order: {variant.sortOrder}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant={variant.isAvailable ? "secondary" : "outline"}
                    disabled={isPending}
                    onClick={() => handleToggle(variant)}
                  >
                    {variant.isAvailable ? "Active" : "Inactive"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => startEdit(variant)}
                    aria-label={`Edit ${variant.name}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>

                  {confirmDeleteId === variant.id ? (
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={isPending}
                        onClick={() => handleDelete(variant.id)}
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
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() => setConfirmDeleteId(variant.id)}
                      aria-label={`Delete ${variant.name}`}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
