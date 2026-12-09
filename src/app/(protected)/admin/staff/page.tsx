import {
  StaffManager,
  type StaffAccountRow,
} from "@/components/admin/staff-manager";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const getParam = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  let page = Math.max(1, Math.min(100_000, Number.parseInt(getParam("page"), 10) || 1));
  const q = getParam("q").trim().slice(0, 100);
  const where: Prisma.UserWhereInput = q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {};

  let staffList: StaffAccountRow[] = [];
  let dbError = false;
  let totalCount = 0;

  try {
    totalCount = await prisma.user.count({ where });
    page = Math.min(page, Math.max(1, Math.ceil(totalCount / PAGE_SIZE)));
    const rows = await prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    staffList = rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to fetch staff accounts:", error);
    dbError = true;
  }

  return <StaffManager staffList={staffList} dbError={dbError} page={page} totalPages={Math.max(1, Math.ceil(totalCount / PAGE_SIZE))} totalCount={totalCount} query={{ q }} />;
}
