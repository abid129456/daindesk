import type { Metadata } from "next";
import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { TableStatus } from "@prisma/client";
import { KioskEntryForm } from "@/components/kiosk/kiosk-entry-form";
import { prisma } from "@/lib/prisma";
import { reconcileAllTableOperationalStatuses } from "@/server/services/tables/table-operations.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kiosk Ordering",
  description: "Enter your DineDesk Table ID to start a self-service order.",
};

export default async function KioskEntryPage() {
  let tables: Array<{
    code: string;
    capacity: number;
    status: TableStatus;
  }> = [];
  let tableLookupError = false;

  try {
    await reconcileAllTableOperationalStatuses();
    tables = await prisma.restaurantTable.findMany({
      where: { isActive: true },
      orderBy: [{ code: "asc" }],
      select: { code: true, capacity: true, status: true },
    });
  } catch (error) {
    console.error("Failed to load active kiosk tables:", error);
    tableLookupError = true;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold tracking-tight text-foreground"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            <span className="text-lg">DineDesk Kiosk</span>
          </Link>

          <Link
            href="/menu"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Public Menu
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <KioskEntryForm tables={tables} tableLookupError={tableLookupError} />
      </main>
    </div>
  );
}
