import { ReservationsManager } from "@/components/admin/reservations-manager";
import { Prisma, ReservationStatus, TableStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import type { AdminReservationRow } from "@/types/reservation";

export const dynamic = "force-dynamic";

interface AdminSelectableTable {
  id: string;
  code: string;
  name: string | null;
  capacity: number;
}

const PAGE_SIZE = 25;

export default async function AdminReservationsPage({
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
  const statuses = Object.values(ReservationStatus) as string[];
  const status = statuses.includes(statusValue) ? statusValue as ReservationStatus : undefined;
  const where: Prisma.ReservationWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [
      { bookingId: { contains: q, mode: "insensitive" as const } },
      { customerName: { contains: q, mode: "insensitive" as const } },
      { customerEmail: { contains: q, mode: "insensitive" as const } },
      { customerPhone: { contains: q, mode: "insensitive" as const } },
    ] } : {}),
  };

  let reservations: AdminReservationRow[] = [];
  let activeTables: AdminSelectableTable[] = [];
  let dbError = false;
  let totalCount = 0;

  try {
    totalCount = await prisma.reservation.count({ where });
    page = Math.min(page, Math.max(1, Math.ceil(totalCount / PAGE_SIZE)));
    const [rows, tableRows] = await Promise.all([
      prisma.reservation.findMany({
        where,
        orderBy: [{ createdAt: "desc" }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          table: { select: { code: true } },
          reviewedBy: { select: { name: true } },
        },
      }),
      prisma.restaurantTable.findMany({
        where: {
          isActive: true,
          status: { not: TableStatus.OUT_OF_SERVICE },
        },
        orderBy: [{ code: "asc" }],
        select: { id: true, code: true, name: true, capacity: true },
      }),
    ]);
    activeTables = tableRows;

    reservations = rows.map((res) => ({
      id: res.id,
      bookingId: res.bookingId,
      customerName: res.customerName,
      customerEmail: res.customerEmail,
      customerPhone: res.customerPhone,
      partySize: res.partySize,
      reservationAt: res.reservationAt.toISOString(),
      durationMinutes: res.durationMinutes,
      status: res.status,
      notes: res.notes,
      rejectionReason: res.rejectionReason,
      tableCode: res.table?.code ?? null,
      reviewedByName: res.reviewedBy?.name ?? null,
      reviewedAt: res.reviewedAt?.toISOString() ?? null,
      createdAt: res.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to fetch reservations:", error);
    dbError = true;
  }

  return (
    <ReservationsManager
      reservations={reservations}
      activeTables={activeTables}
      dbError={dbError}
      page={page}
      totalPages={Math.max(1, Math.ceil(totalCount / PAGE_SIZE))}
      query={{ q, status: status ?? "" }}
    />
  );
}
