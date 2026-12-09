"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { createKioskOrderAction } from "@/app/actions/kiosk";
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
  useKioskCartStore,
  type TableCartSession,
} from "@/stores/kiosk-cart-store";
import type { PublicMenuCategory, PublicMenuItem } from "@/types/menu";
import {
  getKioskOrderConfirmation,
  getKioskOrderConfirmationHref,
  type KioskOrderConfirmation,
} from "@/lib/kiosk/order-flow";

interface KioskTableInfo {
  code: string;
  name: string | null;
  capacity: number;
}

interface KioskOrderingViewProps {
  table: KioskTableInfo;
  categories: PublicMenuCategory[];
  items: PublicMenuItem[];
  dbError?: boolean;
}

const EMPTY_SESSION: TableCartSession = {
  sessionId: "",
  items: [],
  customerName: "",
  customerPhone: "",
  notes: "",
};

export function KioskOrderingView({
  table,
  categories,
  items,
  dbError = false,
}: KioskOrderingViewProps) {
  const router = useRouter();
  const tableCode = table.code.toUpperCase();

  const ensureTableSession = useKioskCartStore((s) => s.ensureTableSession);
  const addItem = useKioskCartStore((s) => s.addItem);
  const updateQuantity = useKioskCartStore((s) => s.updateQuantity);
  const removeItem = useKioskCartStore((s) => s.removeItem);
  const setCustomerInfo = useKioskCartStore((s) => s.setCustomerInfo);
  const resetTableSession = useKioskCartStore((s) => s.resetTableSession);
  const session =
    useKioskCartStore((s) => s.cartsByTable[tableCode]) ?? EMPTY_SESSION;

  useEffect(() => {
    ensureTableSession(tableCode);
  }, [ensureTableSession, tableCode]);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, string>
  >({});
  const [isReviewing, setIsReviewing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] =
    useState<KioskOrderConfirmation | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat =
        selectedCategory === "all" || item.categorySlug === selectedCategory;
      const matchesSearch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [items, selectedCategory, searchQuery]);

  const subtotal = useMemo(
    () =>
      session.items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      ),
    [session.items]
  );

  const totalCount = useMemo(
    () => session.items.reduce((sum, item) => sum + item.quantity, 0),
    [session.items]
  );

  function handleAddToCart(item: PublicMenuItem) {
    if (!item.isAvailable || item.isSoldOut) return;

    const availableVariants = item.variants.filter(
      (v) => v.isAvailable && !v.isSoldOut
    );

    let chosenVariant: PublicMenuItem["variants"][number] | null = null;
    if (availableVariants.length > 0) {
      const selectedId = selectedVariants[item.id];
      chosenVariant =
        availableVariants.find((v) => v.id === selectedId) ??
        availableVariants[0];
    }

    addItem(tableCode, {
      menuItemId: item.id,
      variantId: chosenVariant ? chosenVariant.id : null,
      name: item.name,
      variantName: chosenVariant ? chosenVariant.name : null,
      unitPrice: chosenVariant ? chosenVariant.price : item.basePrice,
    });
  }

  function handlePlaceOrder() {
    if (session.items.length === 0) {
      setCheckoutError("Your cart is empty.");
      return;
    }

    setCheckoutError(null);
    startTransition(async () => {
      const result = await createKioskOrderAction({
        tableCode,
        customerName: session.customerName,
        customerPhone: session.customerPhone,
        notes: session.notes,
        paymentMethod: "CASH",
        items: session.items.map((item) => ({
          menuItemId: item.menuItemId,
          variantId: item.variantId,
          quantity: item.quantity,
          notes: item.notes ?? "",
        })),
      });

      const confirmation = getKioskOrderConfirmation(result, {
        totalAmount: subtotal,
        currency: "BDT",
      });
      if (!confirmation) {
        setCheckoutError(result.message);
        return;
      }

      const confirmationHref = getKioskOrderConfirmationHref(result);
      if (!confirmationHref) {
        setCheckoutError("Unable to open your order confirmation. Please contact the counter.");
        return;
      }

      // Clear ONLY this table's cart & temporary customer info after success
      resetTableSession(tableCode);
      setIsReviewing(false);
      setOrderSuccess(confirmation);
      router.replace(confirmationHref);
    });
  }

  function handleResetOrder() {
    resetTableSession(tableCode);
    setIsReviewing(false);
    setCheckoutError(null);
    setOrderSuccess(null);
  }

  if (orderSuccess) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Card className="status-change border-primary/30 shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <CardTitle className="pt-2 text-2xl sm:text-3xl">
              Order Received!
            </CardTitle>
            <CardDescription>
              Table {tableCode} • Please pay Cash at the counter when called.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="rounded-xl border border-border bg-secondary/40 p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Your Order Number
              </p>
              <p className="mt-1 font-mono text-4xl font-bold tracking-widest text-primary">
                {orderSuccess.orderNumber}
              </p>
              <p className="mt-2 text-sm font-semibold text-foreground">
                Total Due (Cash at Counter):{" "}
                {formatBdt(orderSuccess.totalAmount)}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button asChild size="lg" className="h-12 w-full text-base">
                <Link
                  href={orderSuccess.trackingHref}
                >
                  Track Order Status
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12 w-full"
                onClick={handleResetOrder}
              >
                <RotateCcw className="h-4 w-4" />
                Start New Order
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Kiosk Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/kiosk"
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              aria-label="Change table"
            >
              <UtensilsCrossed className="h-5 w-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground">
                  Table {tableCode}
                </span>
                {table.name && (
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    ({table.name})
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Seats {table.capacity} • Isolated Kiosk Session
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetOrder}
              className="h-10"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">Start New Order</span>
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-10">
              <Link href="/kiosk">Switch Table</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left: Menu Browser */}
        <div className="space-y-6 lg:col-span-8">
          {/* Search & Categories */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes..."
                aria-label="Search kiosk menu"
                className="flex h-12 w-full rounded-xl border border-border bg-background pl-10 pr-10 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`category-chip ${selectedCategory === "all" ? "category-chip-active" : ""} h-10 rounded-xl px-4 text-sm font-semibold transition-colors ${
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`category-chip ${selectedCategory === cat.slug ? "category-chip-active" : ""} h-10 rounded-xl px-4 text-sm font-semibold transition-colors ${
                    selectedCategory === cat.slug
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {dbError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                Unable to load menu items from database right now.
              </span>
            </div>
          )}

          {!dbError && filteredItems.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <UtensilsCrossed className="h-9 w-9 text-muted-foreground" />
                <p className="mt-3 text-base font-semibold">
                  No menu items available
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try another category or clear your search filter.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredItems.map((item) => {
                const unavailable = !item.isAvailable || item.isSoldOut;
                const availableVariants = item.variants.filter(
                  (v) => v.isAvailable && !v.isSoldOut
                );
                const selectedVariantId =
                  selectedVariants[item.id] ?? availableVariants[0]?.id;
                const activeVariant = availableVariants.find(
                  (v) => v.id === selectedVariantId
                );
                const displayPrice = activeVariant
                  ? activeVariant.price
                  : item.basePrice;

                return (
                      <Card
                    key={item.id}
                        className={`menu-card status-change flex flex-col overflow-hidden ${
                      unavailable ? "opacity-70" : ""
                    }`}
                  >
                    <div className="relative aspect-[3/2] w-full border-b border-border bg-muted">
                      <Image
                        src={item.imageUrl || "/images/dish-placeholder.svg"}
                        alt={item.name}
                        width={600}
                        height={400}
                        className="image-zoom h-full w-full object-cover"
                      />
                      {unavailable && (
                        <span className="absolute right-3 top-3 rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-destructive-foreground">
                          Sold Out
                        </span>
                      )}
                    </div>

                    <CardHeader className="flex-1 pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-primary">
                            {item.categoryName}
                          </p>
                          <CardTitle className="mt-0.5 text-lg">
                            {item.name}
                          </CardTitle>
                        </div>
                        <span className="shrink-0 rounded-lg bg-secondary px-2.5 py-1 text-sm font-bold text-secondary-foreground">
                          {formatBdt(displayPrice)}
                        </span>
                      </div>
                      <CardDescription className="line-clamp-2">
                        {item.description ||
                          "Prepared fresh to order in our kitchen."}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-3 pt-0">
                      {item.variants.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.variants.map((variant) => {
                            const varDisabled =
                              unavailable ||
                              !variant.isAvailable ||
                              variant.isSoldOut;
                            const isSelected = selectedVariantId === variant.id;
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                disabled={varDisabled}
                                onClick={() =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [item.id]: variant.id,
                                  }))
                                }
                                className={`min-h-9 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                  isSelected && !varDisabled
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-background text-foreground hover:bg-muted"
                                } disabled:cursor-not-allowed disabled:opacity-45`}
                              >
                                {variant.name} ({formatBdt(variant.price)})
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <Button
                        type="button"
                        size="lg"
                        disabled={unavailable}
                        onClick={() => handleAddToCart(item)}
                        className="h-11 w-full"
                      >
                        <Plus className="h-4 w-4" />
                        {unavailable ? "Unavailable" : "Add to Order"}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Cart & Checkout */}
        <aside className="lg:col-span-4">
          <Card className="sticky top-20 border-border shadow-md">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShoppingBag className="h-5 w-5 text-primary" />
                  Your Order ({totalCount})
                </CardTitle>
                <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-bold text-secondary-foreground">
                  {tableCode}
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {checkoutError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{checkoutError}</span>
                </div>
              )}

              {session.items.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-medium text-foreground">
                    Your cart is empty
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Tap any dish on the left to add it to your table order.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="max-h-72 divide-y divide-border overflow-y-auto pr-1">
                    {session.items.map((item) => (
                      <li key={item.lineKey} className="status-change py-3 first:pt-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.name}
                            </p>
                            {item.variantName && (
                              <p className="text-xs text-primary">
                                {item.variantName}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              {formatBdt(item.unitPrice)} each
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(tableCode, item.lineKey)}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-background p-0.5">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() =>
                                updateQuantity(
                                  tableCode,
                                  item.lineKey,
                                  item.quantity - 1
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() =>
                                updateQuantity(
                                  tableCode,
                                  item.lineKey,
                                  item.quantity + 1
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-foreground">
                            {formatBdt(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Optional Guest Info & Notes */}
                  <div className="space-y-2.5 border-t border-border pt-3">
                    <input
                      type="text"
                      value={session.customerName}
                      onChange={(e) =>
                        setCustomerInfo(tableCode, {
                          customerName: e.target.value,
                        })
                      }
                      placeholder="Your Name (Optional)"
                      aria-label="Customer Name"
                      className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <input
                      type="tel"
                      value={session.customerPhone}
                      onChange={(e) =>
                        setCustomerInfo(tableCode, {
                          customerPhone: e.target.value,
                        })
                      }
                      placeholder="Phone Number (Optional)"
                      aria-label="Customer Phone"
                      className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <textarea
                      rows={2}
                      value={session.notes}
                      onChange={(e) =>
                        setCustomerInfo(tableCode, { notes: e.target.value })
                      }
                      placeholder="Kitchen notes / allergies (Optional)"
                      aria-label="Order Notes"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>

                  {/* Payment Method */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Payment Method
                    </p>
                    <div className="rounded-lg border border-primary bg-secondary/40 p-3 text-sm">
                      <div className="flex items-center justify-between font-semibold text-foreground">
                        <span className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-primary" />
                          Cash at Counter
                        </span>
                        <span className="text-xs text-primary">Selected</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Pay at the counter after placing your order.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <div className="rounded-lg border border-dashed border-border p-2 text-center opacity-70">
                        bKash (Coming Soon)
                      </div>
                      <div className="rounded-lg border border-dashed border-border p-2 text-center opacity-70">
                        Nagad (Coming Soon)
                      </div>
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="space-y-1.5 border-t border-border pt-3 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span>{formatBdt(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-foreground">
                      <span>Total (BDT)</span>
                      <span>{formatBdt(subtotal)}</span>
                    </div>
                  </div>

                  {!isReviewing ? (
                    <Button
                      type="button"
                      size="lg"
                      className="h-12 w-full text-base"
                      onClick={() => {
                        setCheckoutError(null);
                        setIsReviewing(true);
                      }}
                    >
                      Review Order
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-primary/40 bg-secondary/30 p-3">
                      <p className="text-xs font-medium text-foreground">
                        Confirm sending {totalCount}{" "}
                        {totalCount === 1 ? "item" : "items"} for Table{" "}
                        {tableCode} ({formatBdt(subtotal)}) to the kitchen?
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => setIsReviewing(false)}
                        >
                          Back
                        </Button>
                        <Button
                          type="button"
                          disabled={isPending}
                          onClick={handlePlaceOrder}
                        >
                          {isPending && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Place Order
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
