import type { TableStatus } from "@prisma/client";
import { canUseTableForKiosk } from "@/lib/orders/table-occupancy";

export function getKioskTableHref(tableCode: string): string {
  return `/kiosk/${encodeURIComponent(tableCode)}`;
}

export function normalizeKioskTableCode(tableId: string): string {
  return decodeURIComponent(tableId).trim().toUpperCase();
}

export function canOpenKioskMenu(
  table: { isActive: boolean; status: TableStatus } | null
): boolean {
  return Boolean(table && canUseTableForKiosk(table.isActive, table.status));
}
