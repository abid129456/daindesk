"use client";

import { useQuery } from "@tanstack/react-query";
import type { OrderStatus } from "@prisma/client";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock3,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/utils";
import type { PublicTrackedOrder } from "@/types/tracking";

interface OrderTrackerViewProps {
  token: string;
  initialOrder: PublicTrackedOrder;
}

const PROGRESS_STAGES: Array<{
  status: Exclude<OrderStatus, "CANCELLED">;
  label: string;
}> = [
  { status: "RECEIVED", label: "Received" },
  { status: "PREPARING", label: "Preparing" },
  { status: "READY", label: "Ready" },
  { status: "COMPLETED", label: "Completed" },
];

async function fetchTrackedOrder(token: string): Promise<PublicTrackedOrder> {
  const res = await fetch(`/api/track/${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Unable to refresh order status.");
  }
  const data = (await res.json()) as {
    success: boolean;
    order?: PublicTrackedOrder;
  };
  if (!data.success || !data.order) {
    throw new Error("Invalid tracking response.");
  }
  return data.order;
}

export function OrderTrackerView({
  token,
  initialOrder,
}: OrderTrackerViewProps) {
  const {
    data: order = initialOrder,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["public-order-track", token],
    queryFn: () => fetchTrackedOrder(token),
    initialData: initialOrder,
    refetchInterval: 6000,
    refetchIntervalInBackground: false,
  });

  const isCancelled = order.status === "CANCELLED";
  const currentStageIndex = PROGRESS_STAGES.findIndex(
    (s) => s.status === order.status
  );

  return (
    <div className="space-y-6">
      {isError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Live refresh temporarily unavailable. Click Refresh to try again.
          </span>
        </div>
      )}

      <Card className="border-primary/30 shadow-md">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Table {order.tableCodeSnapshot} • Placed{" "}
              {new Date(order.placedAt).toLocaleString()}
            </p>
            <CardTitle className="mt-1 font-mono text-3xl font-bold text-primary">
              Order #{order.orderNumber}
            </CardTitle>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              key={order.status}
              className={`status-change inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-semibold ${
                isCancelled
                  ? "bg-destructive/10 text-destructive"
                  : "bg-secondary text-secondary-foreground"
              }`}
            >
              {isCancelled ? (
                <Ban className="h-4 w-4" />
              ) : (
                <Clock3 className="h-4 w-4 text-primary" />
              )}
              {order.status}
            </span>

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
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Progress Stepper or Cancellation Banner */}
          {isCancelled ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <Ban className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Order Cancelled</p>
                <p className="mt-0.5 text-xs opacity-90">
                  This order has been cancelled. Please speak with a staff
                  member at the counter if you need assistance.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold uppercase tracking-wider">
                  Order Progress
                </span>
                <span>Auto-updates every 6s</span>
              </div>

              <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PROGRESS_STAGES.map((stage, index) => {
                  const isCompleted =
                    currentStageIndex > index ||
                    (order.status === "COMPLETED" &&
                      index === PROGRESS_STAGES.length - 1);
                  const isCurrent =
                    currentStageIndex === index && order.status !== "COMPLETED";

                  return (
                    <li
                      key={stage.status}
                      className={`${isCurrent || isCompleted ? "status-change" : ""} flex items-center gap-2.5 rounded-xl border p-3 text-sm transition-colors ${
                        isCurrent
                          ? "border-primary bg-primary/10 font-semibold text-primary"
                          : isCompleted
                            ? "border-border bg-secondary/70 font-medium text-foreground"
                            : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          isCurrent || isCompleted
                            ? "text-primary"
                            : "text-muted-foreground/50"
                        }`}
                      />
                      <span>{stage.label}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Payment Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 p-4 text-sm">
            <span className="flex items-center gap-2 font-medium">
              <CreditCard className="h-4 w-4 text-primary" />
              Payment: {order.paymentMethod}
            </span>
            <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold">
              {order.paymentStatus}
            </span>
          </div>

          {/* Itemized Snapshots */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Order Summary
            </h2>
            {order.items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No items recorded on this order.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-xl border border-border">
                {order.items.map((item, index) => (
                  <div
                    key={`${item.itemNameSnapshot}-${index}`}
                    className="flex items-center justify-between gap-4 p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {item.quantity} × {item.itemNameSnapshot}
                      </p>
                      {item.variantNameSnapshot && (
                        <p className="text-xs text-muted-foreground">
                          Variant: {item.variantNameSnapshot}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Unit: {formatBdt(item.unitPriceSnapshot)}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatBdt(item.lineTotal)}
                    </span>
                  </div>
                ))}
                <div className="space-y-1 bg-muted/30 p-3.5 text-sm">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatBdt(order.subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-bold text-foreground">
                    <span>Total ({order.currency})</span>
                    <span>{formatBdt(order.totalAmount)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Status Timeline */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Status Timeline
            </h2>
            {order.statusHistory.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No status updates recorded yet.
              </p>
            ) : (
              <ol className="space-y-2.5">
                {order.statusHistory.map((entry, index) => (
                  <li
                    key={`${entry.status}-${entry.createdAt}-${index}`}
                    className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="font-semibold text-foreground">
                        {entry.status}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
