import { TablesManager } from "@/components/admin/tables-manager";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import type { TableStatus } from "@prisma/client";
import { reconcileAllTableOperationalStatuses } from "@/server/services/tables/table-operations.service";

export const dynamic = "force-dynamic";

export interface AdminTableRow {
  id: string;
  code: string;
  name: string | null;
  capacity: number;
  status: TableStatus;
  isActive: boolean;
}

export default async function AdminTablesPage() {
  await requireAdmin();

  let tables: AdminTableRow[] = [];
  let dbError = false;

  try {
    await reconcileAllTableOperationalStatuses();
    const rows = await prisma.restaurantTable.findMany({
      orderBy: [{ code: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        capacity: true,
        status: true,
        isActive: true,
      },
    });
    tables = rows;
  } catch (error) {
    console.error("Failed to fetch restaurant tables:", error);
    dbError = true;
  }

  return <TablesManager tables={tables} dbError={dbError} />;
}
