import Link from "next/link";
import { TableStatus } from "@prisma/client";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { KioskOrderingView } from "@/components/kiosk/kiosk-ordering-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicMenuData } from "@/server/services/menu/public-menu.service";
import {
  canOpenKioskMenu,
  normalizeKioskTableCode,
} from "@/lib/kiosk-navigation";
import { reconcileTableByCode } from "@/server/services/tables/table-operations.service";

export const dynamic = "force-dynamic";

interface KioskTablePageProps {
  params: Promise<{ tableId: string }>;
}

export default async function KioskTablePage({ params }: KioskTablePageProps) {
  const { tableId } = await params;
  const normalizedCode = normalizeKioskTableCode(tableId);

  let table: {
    code: string;
    name: string | null;
    capacity: number;
    isActive: boolean;
    status: TableStatus;
  } | null = null;
  let tableLookupError = false;

  try {
    table = await reconcileTableByCode(normalizedCode);
  } catch (error) {
    console.error("Failed to look up kiosk table:", error);
    tableLookupError = true;
  }

  if (
    tableLookupError ||
    !table ||
    !canOpenKioskMenu(table)
  ) {
    const reason = tableLookupError
      ? "Unable to verify this table with the database right now."
      : !table || !table.isActive
        ? `Table "${normalizedCode}" was not found or is inactive.`
        : `Table ${table.code} is currently ${table.status.toLowerCase().replace(/_/g, " ")}.`;

    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <Card className="w-full max-w-md border-destructive/30 shadow-md">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="h-6 w-6" />
            </div>
            <CardTitle className="pt-2">Table Unavailable</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 text-center">
            <p className="text-sm text-muted-foreground">{reason}</p>
            <Button asChild className="w-full">
              <Link href="/kiosk">
                <ArrowLeft className="h-4 w-4" />
                Enter Another Table ID
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const { categories, items, dbError } = await getPublicMenuData();

  return (
    <KioskOrderingView
      table={{
        code: table.code,
        name: table.name,
        capacity: table.capacity,
      }}
      categories={categories}
      items={items}
      dbError={dbError}
    />
  );
}
