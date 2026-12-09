"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  Loader2,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { chefUpdateOrderStatusAction } from "@/app/actions/chef";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { KitchenOrderCard, KitchenOrderStatus } from "@/types/chef";

interface KitchenBoardProps {
  chefName: string;
  initialOrders: KitchenOrderCard[];
  initialError?: boolean;
}

function formatElapsedTime(placedAtIso: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(placedAtIso).getTime()) / 1000)
  );
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hours}h ${remMins}m ago`;
}

async function fetchKitchenOrders(): Promise<KitchenOrderCard[]> {
  const res = await fetch("/api/chef/orders", {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Failed to refresh kitchen orders.");
  }
  const data = (await res.json()) as {
    success: boolean;
    orders?: KitchenOrderCard[];
  };
  if (!data.success || !data.orders) {
    throw new Error("Invalid kitchen response.");
  }
  return data.orders;
}

const COLUMNS: Array<{
  status: KitchenOrderStatus;
  title: string;
  subtitle: string;
  badgeClass: string;
}> = [
  {
    status: "RECEIVED",
    title: "Received",
    subtitle: "New incoming orders",
    badgeClass: "bg-accent/20 text-foreground border-accent/40",
  },
  {
    status: "PREPARING",
    title: "Preparing",
    subtitle: "Currently cooking",
    badgeClass: "bg-secondary text-secondary-foreground border-border",
  },
  {
    status: "READY",
    title: "Ready",
    subtitle: "Awaiting counter / pickup",
    badgeClass: "bg-primary/15 text-primary border-primary/40",
  },
];

export function KitchenBoard({
  chefName,
  initialOrders,
  initialError = false,
}: KitchenBoardProps) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => clearInterval(timer);
  }, []);

  const {
    data: orders = initialOrders,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["chef-kitchen-orders"],
    queryFn: fetchKitchenOrders,
    initialData: initialOrders,
    refetchInterval: 6000,
    refetchIntervalInBackground: false,
  });

  const grouped = useMemo(() => {
    const map: Record<KitchenOrderStatus, KitchenOrderCard[]> = {
      RECEIVED: [],
      PREPARING: [],
      READY: [],
    };
    for (const order of orders) {
      if (map[order.status]) {
        map[order.status].push(order);
      }
    }
    return map;
  }, [orders]);

  function handleAdvance(
    order: KitchenOrderCard,
    nextStatus: "PREPARING" | "READY"
  ) {
    if (order.status !== "RECEIVED" && order.status !== "PREPARING") {
      return;
    }

    setFeedback(null);
    setUpdatingOrderId(order.id);
    const fromStatus = order.status;

    startTransition(async () => {
      const result = await chefUpdateOrderStatusAction({
        orderId: order.id,
        expectedFromStatus: fromStatus,
        nextStatus,
      });

      setUpdatingOrderId(null);
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      await queryClient.invalidateQueries({
        queryKey: ["chef-kitchen-orders"],
      });
    });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* KDS Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ChefHat className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                Chef Kitchen Display
              </h1>
              <p className="text-xs text-muted-foreground">
                Signed in as {chefName} • Auto-refresh every 6s
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <form action={logoutAction}>
              <Button type="submit" variant="secondary" size="sm">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {(initialError || isError) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Unable to sync kitchen orders from the database. Click Refresh to
              retry.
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

        {/* 3-Column KDS Board */}
        <div className="grid gap-6 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const columnOrders = grouped[col.status];
            return (
              <section
                key={col.status}
                aria-label={`${col.title} Orders`}
                className="flex flex-col rounded-2xl border border-border bg-card/60 p-4"
              >
                <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      {col.title}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {col.subtitle}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${col.badgeClass}`}
                  >
                    {columnOrders.length}
                  </span>
                </div>

                {columnOrders.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      No {col.title.toLowerCase()} orders
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {columnOrders.map((order) => {
                      const busy = isPending && updatingOrderId === order.id;

                      return (
                        <Card key={`${order.id}-${order.status}`} className="status-change shadow-sm">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between gap-2">
                              <CardTitle className="font-mono text-xl font-bold text-primary">
                                #{order.orderNumber}
                              </CardTitle>
                              <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-bold text-secondary-foreground">
                                Table {order.tableCodeSnapshot}
                              </span>
                            </div>
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Clock className="h-3.5 w-3.5" />
                              {formatElapsedTime(order.placedAt, nowMs)}
                            </p>
                          </CardHeader>

                          <CardContent className="space-y-4">
                            <ul className="divide-y divide-border rounded-lg border border-border bg-background/60">
                              {order.items.map((item) => (
                                <li key={item.id} className="p-2.5 text-sm">
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-foreground">
                                      {item.quantity} × {item.itemNameSnapshot}
                                    </span>
                                  </div>
                                  {item.variantNameSnapshot && (
                                    <p className="text-xs font-medium text-primary">
                                      Variant: {item.variantNameSnapshot}
                                    </p>
                                  )}
                                  {item.notes && (
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                      Note: {item.notes}
                                    </p>
                                  )}
                                </li>
                              ))}
                            </ul>

                            {order.notes && (
                              <div className="rounded-lg border border-accent/40 bg-accent/10 p-2.5 text-xs text-foreground">
                                <span className="font-semibold">
                                  Order Note:{" "}
                                </span>
                                {order.notes}
                              </div>
                            )}

                            {order.status === "RECEIVED" && (
                              <Button
                                type="button"
                                size="lg"
                                className="h-11 w-full"
                                disabled={busy}
                                onClick={() =>
                                  handleAdvance(order, "PREPARING")
                                }
                              >
                                {busy ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <ArrowRight className="h-4 w-4" />
                                )}
                                Start Preparing
                              </Button>
                            )}

                            {order.status === "PREPARING" && (
                              <Button
                                type="button"
                                size="lg"
                                className="h-11 w-full"
                                disabled={busy}
                                onClick={() => handleAdvance(order, "READY")}
                              >
                                {busy ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                                Mark Ready
                              </Button>
                            )}

                            {order.status === "READY" && (
                              <div className="rounded-lg bg-primary/10 px-3 py-2 text-center text-xs font-semibold text-primary">
                                Ready for Counter / Pickup
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
