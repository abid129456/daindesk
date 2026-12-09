"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Eye,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { updateOrderStatusAction } from "@/app/actions/order";
import { collectCashPaymentAction } from "@/app/actions/payment";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/utils";
import { ALLOWED_ORDER_TRANSITIONS } from "@/lib/validations/order";
import type { AdminOrderRow } from "@/types/order";
import { PaginationControls } from "@/components/admin/pagination-controls";

interface OrdersManagerProps {
  orders: AdminOrderRow[];
  dbError?: boolean;
  page: number;
  totalPages: number;
  archivedCount: number;
  query: { q: string; status: string; paymentStatus: string; view: string };
}

const ORDER_STATUS_BADGES: Record<OrderStatus, string> = {
  RECEIVED: "bg-accent/20 text-foreground border-accent/40",
  PREPARING: "bg-secondary text-secondary-foreground border-border",
  READY: "bg-primary/15 text-primary border-primary/40",
  COMPLETED: "bg-primary text-primary-foreground border-primary",
  CANCELLED: "bg-destructive/10 text-destructive border-destructive/30",
};

const PAYMENT_STATUS_BADGES: Record<PaymentStatus, string> = {
  PENDING: "bg-accent/20 text-foreground border-accent/40",
  PAID: "bg-secondary text-secondary-foreground border-border",
  FAILED: "bg-destructive/10 text-destructive border-destructive/30",
  REFUNDED: "bg-muted text-muted-foreground border-border",
  PARTIALLY_REFUNDED: "bg-muted text-muted-foreground border-border",
};

export function OrdersManager({
  orders,
  dbError = false,
  page,
  totalPages,
  archivedCount,
  query,
}: OrdersManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<
    string | null
  >(null);
  const [confirmCashPaymentId, setConfirmCashPaymentId] = useState<
    string | null
  >(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const filteredOrders = orders;

  function handleStatusChange(
    orderId: string,
    nextStatus: OrderStatus,
    note?: string
  ) {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateOrderStatusAction({
        orderId,
        nextStatus,
        note,
      });

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        setStatusNote("");
        setConfirmCancelOrderId(null);
        router.refresh();
      }
    });
  }

  function handleCollectCashPayment(paymentId: string) {
    setFeedback(null);
    startTransition(async () => {
      const result = await collectCashPaymentAction({ paymentId });
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        setConfirmCashPaymentId(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {query.view === "archived" ? "Archived Orders" : "Orders"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {query.view === "archived"
              ? "Completed and fully paid orders. Records and payment history are preserved."
              : "Monitor kiosk orders, inspect item snapshots and payment statuses, and manage valid order status transitions."}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link
            href={
              query.view === "archived"
                ? "/admin/orders"
                : "/admin/orders?view=archived"
            }
          >
            {query.view === "archived"
              ? "Back to Active Orders"
              : `Archived Orders (${archivedCount})`}
          </Link>
        </Button>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Unable to load orders from MongoDB. Check `DATABASE_URL` in `.env`.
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

      {/* Search & Filters */}
      <Card>
        <form action="/admin/orders" method="get" className="grid gap-3 p-6 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <input type="hidden" name="view" value={query.view} />
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              name="q"
              defaultValue={query.q}
              placeholder="Search order #, table, or customer..."
              aria-label="Search orders"
              className="flex h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <select
            name="status"
            aria-label="Filter by order status"
            defaultValue={query.status || "ALL"}
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All Order Statuses</option>
            <option value="RECEIVED">RECEIVED</option>
            <option value="PREPARING">PREPARING</option>
            <option value="READY">READY</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>

          <select
            name="paymentStatus"
            aria-label="Filter by payment status"
            defaultValue={query.paymentStatus || "ALL"}
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="PAID">PAID</option>
            <option value="FAILED">FAILED</option>
            <option value="REFUNDED">REFUNDED</option>
            <option value="PARTIALLY_REFUNDED">PARTIALLY_REFUNDED</option>
          </select>
          <Button type="submit" className="sm:col-span-4 sm:justify-self-end">Apply filters</Button>
        </form>
      </Card>

      {/* Order Details Panel */}
      {selectedOrder && (
        <Card className="border-primary/40 shadow-md">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Order #{selectedOrder.orderNumber} • Table{" "}
                {selectedOrder.tableCodeSnapshot}
              </p>
              <CardTitle className="mt-1">
                {selectedOrder.customerName || "Guest Customer"}
              </CardTitle>
              <CardDescription>
                Placed {new Date(selectedOrder.createdAt).toLocaleString()}
                {selectedOrder.customerPhone
                  ? ` • ${selectedOrder.customerPhone}`
                  : ""}
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedOrderId(null);
                setConfirmCancelOrderId(null);
              }}
              aria-label="Close order details"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </CardHeader>

          <CardContent className="space-y-6">
            {selectedOrder.notes && (
              <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                <p className="text-xs font-semibold text-muted-foreground">
                  Customer Order Notes
                </p>
                <p className="mt-1">{selectedOrder.notes}</p>
              </div>
            )}

            {/* Items & Totals */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Order Items
              </h3>
              <div className="divide-y divide-border rounded-xl border border-border">
                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {item.quantity} × {item.itemNameSnapshot}
                      </p>
                      {item.variantNameSnapshot && (
                        <p className="text-xs text-primary">
                          Variant: {item.variantNameSnapshot}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Unit Price: {formatBdt(item.unitPriceSnapshot)}
                      </p>
                      {item.notes && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Note: {item.notes}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold">
                      {formatBdt(item.lineTotal)}
                    </span>
                  </div>
                ))}
                <div className="space-y-1 bg-muted/30 p-3.5 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatBdt(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tax</span>
                    <span>{formatBdt(selectedOrder.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-foreground">
                    <span>Total ({selectedOrder.currency})</span>
                    <span>{formatBdt(selectedOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Info */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Payment Information
              </h3>
              <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold">
                    <CreditCard className="h-4 w-4 text-primary" />
                    {selectedOrder.paymentMethod}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      PAYMENT_STATUS_BADGES[selectedOrder.paymentStatus]
                    }`}
                  >
                    {selectedOrder.paymentStatus}
                  </span>
                </div>
                {selectedOrder.payments.map((pay) => (
                  <div key={pay.id} className="mt-2 text-xs text-muted-foreground">
                    <p>
                      Amount: {formatBdt(pay.amount)} ({pay.currency})
                    {pay.gatewayReference
                      ? ` • Ref: ${pay.gatewayReference}`
                      : ""}
                    {pay.paidAt
                      ? ` • Paid: ${new Date(pay.paidAt).toLocaleString()}`
                      : " • Awaiting counter payment"}
                    </p>
                    {pay.method === PaymentMethod.CASH &&
                      pay.status === PaymentStatus.PAID && (
                      <p className="mt-1">
                        Collected by {pay.collectedByName ?? "Admin"}
                        {pay.paidAt
                          ? ` on ${new Date(pay.paidAt).toLocaleString()}`
                          : ""}
                      </p>
                    )}
                    {pay.method === PaymentMethod.CASH &&
                      pay.status === PaymentStatus.PENDING &&
                      selectedOrder.paymentStatus === PaymentStatus.PENDING && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {confirmCashPaymentId === pay.id ? (
                            <>
                              <span>Confirm cash was received?</span>
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleCollectCashPayment(pay.id)}
                              >
                                {isPending && (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                )}
                                Confirm Collection
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isPending}
                                onClick={() => setConfirmCashPaymentId(null)}
                              >
                                Keep Pending
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => setConfirmCashPaymentId(pay.id)}
                            >
                              Collect Cash
                            </Button>
                          )}
                        </div>
                      )}
                  </div>
                ))}
              </div>
            </div>

            {/* Status Update Controls */}
            {ALLOWED_ORDER_TRANSITIONS[selectedOrder.status].length > 0 && (
              <div className="space-y-3 rounded-xl border border-border bg-secondary/25 p-4">
                <h3 className="text-sm font-semibold">Update Order Status</h3>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional status change note..."
                  aria-label="Status change note"
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />

                <div className="flex flex-wrap gap-2">
                  {ALLOWED_ORDER_TRANSITIONS[selectedOrder.status].map(
                    (targetStatus) => {
                      if (targetStatus === OrderStatus.CANCELLED) {
                        return confirmCancelOrderId === selectedOrder.id ? (
                          <div
                            key={targetStatus}
                            className="inline-flex items-center gap-2"
                          >
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={isPending}
                              onClick={() =>
                                handleStatusChange(
                                  selectedOrder.id,
                                  OrderStatus.CANCELLED,
                                  statusNote
                                )
                              }
                            >
                              {isPending && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              Confirm Cancel
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => setConfirmCancelOrderId(null)}
                            >
                              Keep Order
                            </Button>
                          </div>
                        ) : (
                          <Button
                            key={targetStatus}
                            size="sm"
                            variant="destructive"
                            disabled={isPending}
                            onClick={() =>
                              setConfirmCancelOrderId(selectedOrder.id)
                            }
                          >
                            Cancel Order
                          </Button>
                        );
                      }

                      return (
                        <Button
                          key={targetStatus}
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            handleStatusChange(
                              selectedOrder.id,
                              targetStatus,
                              statusNote
                            )
                          }
                        >
                          {isPending && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Mark {targetStatus}
                        </Button>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            {/* Status History */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Order Status History
              </h3>
              <div className="divide-y divide-border rounded-xl border border-border">
                {selectedOrder.statusHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">
                        {entry.fromStatus
                          ? `${entry.fromStatus} → ${entry.toStatus}`
                          : entry.toStatus}
                      </span>
                      {entry.changedByName && (
                        <span className="text-muted-foreground">
                          {" "}
                          by {entry.changedByName}
                        </span>
                      )}
                      {entry.note && (
                        <p className="mt-0.5 text-muted-foreground">
                          {entry.note}
                        </p>
                      )}
                    </div>
                    <span className="text-muted-foreground">
                      {new Date(entry.changedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <ClipboardList className="h-9 w-9 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">No orders found</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {orders.length === 0
                ? query.view === "archived"
                  ? "Completed and paid orders will appear here."
                  : "Orders placed from the self-service kiosk will appear here."
                : "No orders match your current search or filter criteria."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order #</th>
                  <th className="px-4 py-3 font-semibold">Table</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Order Status</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredOrders.map((order, index) => (
                  <tr key={order.id} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }} className="admin-row-enter hover:bg-muted/30">
                    <td className="px-4 py-3.5 font-mono font-bold text-primary">
                      #{order.orderNumber}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold">
                      {order.tableCodeSnapshot}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-foreground">
                        {order.customerName || "Guest"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">
                      {formatBdt(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          ORDER_STATUS_BADGES[order.status]
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-medium text-foreground">
                          {order.paymentMethod}
                        </span>
                        <span
                          className={`inline-flex w-fit rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            PAYMENT_STATUS_BADGES[order.paymentStatus]
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {new Date(order.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant={
                          selectedOrderId === order.id ? "default" : "outline"
                        }
                        onClick={() => {
                          setSelectedOrderId(
                            selectedOrderId === order.id ? null : order.id
                          );
                          setConfirmCancelOrderId(null);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <PaginationControls pathname="/admin/orders" page={page} totalPages={totalPages} query={query} />
    </div>
  );
}
