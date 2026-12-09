import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FolderTree,
  CookingPot,
  Plus,
  Table2,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { formatBdt } from "@/lib/utils";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { NON_ARCHIVED_ORDER_WHERE } from "@/lib/orders/archive-rules";
import { OrderStatus, PaymentStatus, ReservationStatus, TableStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  let totalCategories = 0;
  let totalItems = 0;
  let availableItems = 0;
  let unavailableItems = 0;
  let recentItems: Array<{
    id: string;
    name: string;
    basePrice: number;
    isAvailable: boolean;
    isSoldOut: boolean;
    updatedAt: Date;
    category: { name: string };
  }> = [];
  let dbError = false;
  let operational = {
    totalOrders: 0, todayOrders: 0, revenue: 0, pendingPayments: 0,
    todayReservations: 0, pendingReservations: 0, activeTables: 0,
    availableTables: 0, preparingOrders: 0, readyOrders: 0,
  };
  let recentOrders: Array<{ orderNumber: string; status: OrderStatus; totalAmount: number; currency: string; placedAt: Date }> = [];
  let recentReservations: Array<{ bookingId: string; customerName: string; partySize: number; reservationAt: Date; status: ReservationStatus }> = [];

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const [catCount, itemCount, availCount, unavailCount, recent,
      totalOrders, todayOrders, revenue, pendingPayments, todayReservations,
      pendingReservations, activeTables, availableTables, preparingOrders,
      readyOrders, ordersRecent, reservationsRecent] =
      await Promise.all([
        prisma.menuCategory.count(),
        prisma.menuItem.count(),
        prisma.menuItem.count({
          where: { isAvailable: true, isSoldOut: false },
        }),
        prisma.menuItem.count({
          where: { OR: [{ isAvailable: false }, { isSoldOut: true }] },
        }),
        prisma.menuItem.findMany({
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: {
            id: true,
            name: true,
            basePrice: true,
            isAvailable: true,
            isSoldOut: true,
            updatedAt: true,
            category: { select: { name: true } },
          },
        }),
        prisma.order.count({ where: NON_ARCHIVED_ORDER_WHERE }),
        prisma.order.count({
          where: {
            AND: [
              { createdAt: { gte: today, lt: tomorrow } },
              NON_ARCHIVED_ORDER_WHERE,
            ],
          },
        }),
        prisma.payment.aggregate({
          where: {
            status: PaymentStatus.PAID,
            order: { is: { status: { not: OrderStatus.CANCELLED } } },
          },
          _sum: { amount: true },
        }),
        prisma.order.count({
          where: {
            paymentStatus: PaymentStatus.PENDING,
            status: { not: OrderStatus.CANCELLED },
          },
        }),
        prisma.reservation.count({ where: { reservationAt: { gte: today, lt: tomorrow } } }),
        prisma.reservation.count({ where: { status: ReservationStatus.PENDING } }),
        prisma.restaurantTable.count({ where: { isActive: true } }),
        prisma.restaurantTable.count({ where: { isActive: true, status: TableStatus.AVAILABLE } }),
        prisma.order.count({ where: { status: OrderStatus.PREPARING } }),
        prisma.order.count({ where: { status: OrderStatus.READY } }),
        prisma.order.findMany({
          where: NON_ARCHIVED_ORDER_WHERE,
          orderBy: { placedAt: "desc" }, take: 5,
          select: { orderNumber: true, status: true, totalAmount: true, currency: true, placedAt: true },
        }),
        prisma.reservation.findMany({
          orderBy: { createdAt: "desc" }, take: 5,
          select: { bookingId: true, customerName: true, partySize: true, reservationAt: true, status: true },
        }),
      ]);

    totalCategories = catCount;
    totalItems = itemCount;
    availableItems = availCount;
    unavailableItems = unavailCount;
    recentItems = recent;
    operational = {
      totalOrders, todayOrders, revenue: revenue._sum.amount ?? 0, pendingPayments,
      todayReservations, pendingReservations, activeTables, availableTables,
      preparingOrders, readyOrders,
    };
    recentOrders = ordersRecent;
    recentReservations = reservationsRecent;
  } catch (error) {
    console.error("Admin dashboard DB error:", error);
    dbError = true;
  }

  const stats = [
    {
      label: "Total Categories",
      value: totalCategories,
      icon: FolderTree,
      href: "/admin/categories",
    },
    {
      label: "Total Menu Items",
      value: totalItems,
      icon: UtensilsCrossed,
      href: "/admin/menu-items",
    },
    {
      label: "Available Items",
      value: availableItems,
      icon: CheckCircle2,
      href: "/admin/menu-items?availability=available",
    },
    {
      label: "Unavailable / Sold Out",
      value: unavailableItems,
      icon: XCircle,
      href: "/admin/menu-items?availability=unavailable",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back, {admin.name}. Manage restaurant categories, menu
            items, and variants.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/categories">
              <Plus className="h-4 w-4" />
              Manage Categories
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/menu-items">
              <Plus className="h-4 w-4" />
              Manage Menu Items
            </Link>
          </Button>
        </div>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Database connection unavailable</p>
            <p className="mt-0.5 text-xs opacity-90">
              Ensure your MongoDB replica set `DATABASE_URL` is configured in
              `.env` and run `npm run db:push`.
            </p>
          </div>
        </div>
      )}

      {/* Metrics */}
      <section aria-label="Restaurant operations" className="space-y-3">
        <h2 className="text-lg font-semibold">Operations</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Active Orders", operational.totalOrders, "/admin/orders", ClipboardList],
            ["Today's Orders", operational.todayOrders, "/admin/orders", ClipboardList],
            ["Collected Revenue", formatBdt(operational.revenue), "/admin/orders?paymentStatus=PAID", CheckCircle2],
            ["Pending Payments", operational.pendingPayments, "/admin/orders?paymentStatus=PENDING", AlertCircle],
            ["Today's Reservations", operational.todayReservations, "/admin/reservations", CalendarDays],
            ["Pending Reservations", operational.pendingReservations, "/admin/reservations?status=PENDING", CalendarDays],
            ["Active Tables", operational.activeTables, "/admin/tables", Table2],
            ["Available Tables", operational.availableTables, "/admin/tables", Table2],
            ["Preparing Orders", operational.preparingOrders, "/admin/orders?status=PREPARING", CookingPot],
            ["Ready Orders", operational.readyOrders, "/admin/orders?status=READY", CheckCircle2],
          ].map(([label, value, href, Icon], index) => {
            const MetricIcon = Icon as typeof ClipboardList;
            return <ScrollReveal key={String(label)} delay={Math.min(index, 8) * 45}><Link href={String(href)} className="group block"><Card className="h-full transition-colors group-hover:border-primary/40"><CardHeader className="flex flex-row items-center justify-between pb-2"><CardDescription className="text-xs font-medium uppercase tracking-wide">{label as string}</CardDescription><MetricIcon className="h-4 w-4 text-primary" /></CardHeader><CardContent><p className="text-2xl font-bold">{value as string | number}</p></CardContent></Card></Link></ScrollReveal>;
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Recent Orders</CardTitle><CardDescription>Latest five orders from MongoDB.</CardDescription></CardHeader><CardContent>{recentOrders.length === 0 ? <p className="text-sm text-muted-foreground">No orders yet.</p> : <div className="divide-y divide-border">{recentOrders.map((order) => <div key={order.orderNumber} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div><p className="font-medium">#{order.orderNumber}</p><p className="text-xs text-muted-foreground">{order.status} · {order.placedAt.toLocaleString()}</p></div><span className="text-sm font-semibold">{formatBdt(order.totalAmount)}</span></div>)}</div>}</CardContent></Card>
        <Card><CardHeader><CardTitle>Recent Reservations</CardTitle><CardDescription>Latest five scheduled reservations.</CardDescription></CardHeader><CardContent>{recentReservations.length === 0 ? <p className="text-sm text-muted-foreground">No reservations yet.</p> : <div className="divide-y divide-border">{recentReservations.map((reservation) => <div key={reservation.bookingId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div><p className="font-medium">{reservation.customerName} · {reservation.partySize} guests</p><p className="text-xs text-muted-foreground">{reservation.bookingId} · {reservation.reservationAt.toLocaleString()}</p></div><span className="text-xs font-semibold">{reservation.status}</span></div>)}</div>}</CardContent></Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href} className="group block">
              <Card className="transition-all group-hover:border-primary/40 group-hover:shadow-md">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wider">
                    {stat.label}
                  </CardDescription>
                  <Icon className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold tracking-tight">
                    {stat.value}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent Menu Updates & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Menu Updates</CardTitle>
              <CardDescription>
                Latest 5 menu items created or modified in MongoDB.
              </CardDescription>
            </div>
            <Link
              href="/admin/menu-items"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center">
                <p className="text-sm font-medium text-foreground">
                  No menu items yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Create a category first, then add your first menu item.
                </p>
                <Button asChild size="sm" variant="outline" className="mt-4">
                  <Link href="/admin/categories">Go to Categories</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentItems.map((item) => {
                  const active = item.isAvailable && !item.isSoldOut;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.category.name} • Updated{" "}
                          {item.updatedAt.toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-sm font-semibold text-foreground">
                          {formatBdt(item.basePrice)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            active
                              ? "bg-secondary text-secondary-foreground"
                              : "bg-destructive/10 text-destructive"
                          }`}
                        >
                          {item.isSoldOut
                            ? "Sold Out"
                            : item.isAvailable
                              ? "Available"
                              : "Hidden"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common menu administration shortcuts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/admin/categories">
                Create or Edit Categories
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/admin/menu-items">
                Add Items & Variants
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full justify-between">
              <Link href="/menu">
                Preview Public Menu
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
