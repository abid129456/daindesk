import { OrdersManager } from "@/components/admin/orders-manager";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import type { AdminOrderRow } from "@/types/order";
import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import {
  ARCHIVED_ORDER_WHERE,
  NON_ARCHIVED_ORDER_WHERE,
} from "@/lib/orders/archive-rules";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const getParam = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  let page = Math.max(1, Math.min(100_000, Number.parseInt(getParam("page"), 10) || 1));
  const q = getParam("q").trim().slice(0, 100);
  const statusValue = getParam("status");
  const paymentValue = getParam("paymentStatus");
  const requestedView = getParam("view");
  const view = requestedView === "archived" ? "archived" : "active";
  const orderStatuses = Object.values(OrderStatus) as string[];
  const paymentStatuses = Object.values(PaymentStatus) as string[];
  const status = orderStatuses.includes(statusValue) ? statusValue as OrderStatus : undefined;
  const paymentStatus = paymentStatuses.includes(paymentValue) ? paymentValue as PaymentStatus : undefined;
  const conditions: Prisma.OrderWhereInput[] = [
    view === "archived"
      ? ARCHIVED_ORDER_WHERE
      : NON_ARCHIVED_ORDER_WHERE,
  ];
  if (status) conditions.push({ status });
  if (paymentStatus) conditions.push({ paymentStatus });
  if (q) conditions.push({ OR: [
      { orderNumber: { contains: q, mode: "insensitive" as const } },
      { tableCodeSnapshot: { contains: q, mode: "insensitive" as const } },
      { customerName: { contains: q, mode: "insensitive" as const } },
    ] });
  const where: Prisma.OrderWhereInput = { AND: conditions };

  let orders: AdminOrderRow[] = [];
  let dbError = false;
  let archivedCount = 0;

  try {
    archivedCount = await prisma.order.count({
      where: ARCHIVED_ORDER_WHERE,
    });
    const totalCount = await prisma.order.count({ where });
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    page = Math.min(page, totalPages);
    const rows = await prisma.order.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        items: true,
        payments: {
          include: {
            collectedBy: { select: { name: true } },
          },
        },
        statusHistory: {
          orderBy: { changedAt: "asc" },
          take: 50,
          include: {
            changedBy: { select: { name: true } },
          },
        },
      },
    });

    orders = rows.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      tableCodeSnapshot: order.tableCodeSnapshot,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      notes: order.notes,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      currency: order.currency,
      subtotal: order.subtotal,
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
      placedAt: order.placedAt.toISOString(),
      completedAt: order.completedAt?.toISOString() ?? null,
      cancelledAt: order.cancelledAt?.toISOString() ?? null,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        id: item.id,
        itemNameSnapshot: item.itemNameSnapshot,
        variantNameSnapshot: item.variantNameSnapshot,
        unitPriceSnapshot: item.unitPriceSnapshot,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
        notes: item.notes,
      })),
      payments: order.payments.map((pay) => ({
        id: pay.id,
        method: pay.method,
        status: pay.status,
        amount: pay.amount,
        currency: pay.currency,
        gatewayTransactionId: pay.gatewayTransactionId,
        gatewayReference: pay.gatewayReference,
        paidAt: pay.paidAt?.toISOString() ?? null,
        collectedByName: pay.collectedBy?.name ?? null,
      })),
      statusHistory: order.statusHistory.map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        note: h.note,
        changedByName: h.changedBy?.name ?? null,
        changedAt: h.changedAt.toISOString(),
      })),
    }));
    return <OrdersManager orders={orders} dbError={dbError} page={page} totalPages={totalPages} archivedCount={archivedCount} query={{ q, status: status ?? "", paymentStatus: paymentStatus ?? "", view }} />;
  } catch (error) {
    console.error("Failed to fetch admin orders:", error);
    dbError = true;
  }

  return <OrdersManager orders={orders} dbError={dbError} page={page} totalPages={1} archivedCount={archivedCount} query={{ q, status: status ?? "", paymentStatus: paymentStatus ?? "", view }} />;
}
