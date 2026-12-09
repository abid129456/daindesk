"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Clock,
  RefreshCw,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { PublicPickupOrder } from "@/types/tracking";

interface PickupDisplayPayload {
  orders: PublicPickupOrder[];
  fetchedAt: string;
}

interface PickupDisplayBoardProps {
  initialOrders: PublicPickupOrder[];
  initialFetchedAt: string;
  initialError?: boolean;
}

async function fetchPickupOrders(): Promise<PickupDisplayPayload> {
  const res = await fetch("/api/pickup-display", {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Failed to fetch ready orders.");
  }
  const data = (await res.json()) as {
    success: boolean;
    orders?: PublicPickupOrder[];
    fetchedAt?: string;
  };
  if (!data.success || !data.orders) {
    throw new Error("Invalid pickup display response.");
  }
  return {
    orders: data.orders,
    fetchedAt: data.fetchedAt ?? new Date().toISOString(),
  };
}

export function PickupDisplayBoard({
  initialOrders,
  initialFetchedAt,
  initialError = false,
}: PickupDisplayBoardProps) {
  const { data, isFetching, isLoading, isError, refetch } = useQuery({
    queryKey: ["public-pickup-display"],
    queryFn: fetchPickupOrders,
    initialData: {
      orders: initialOrders,
      fetchedAt: initialFetchedAt,
    },
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const orders = data.orders;
  const lastUpdated = new Date(data.fetchedAt).toLocaleTimeString();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Monitor Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <UtensilsCrossed className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                DineDesk
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                ORDER PICKUP
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span>Last updated: {lastUpdated}</span>
            </div>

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
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {(initialError || isError) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              Unable to refresh ready orders right now. Click Refresh to retry.
            </span>
          </div>
        )}

        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-bold tracking-wide sm:text-2xl">
              READY ORDERS
            </h2>
          </div>

          <span className="rounded-full bg-primary px-4 py-1 text-sm font-bold text-primary-foreground">
            {orders.length} Ready
          </span>
        </div>

        {isLoading ? (
          <div
            aria-busy="true"
            className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-2xl border border-border bg-card"
              />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-20 text-center">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-xl font-semibold text-foreground">
                No orders ready for pickup yet
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Orders marked as READY by our kitchen will appear here
                automatically.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {orders.map((order) => (
              <Card
                key={order.orderNumber}
                className="status-change border-2 border-primary/40 bg-card shadow-md"
              >
                <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
                  <span className="rounded-full bg-secondary px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-secondary-foreground">
                    Ready for Pickup
                  </span>
                  <p className="mt-3 font-mono text-5xl font-extrabold tracking-widest text-primary sm:text-6xl">
                    #{order.orderNumber}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
