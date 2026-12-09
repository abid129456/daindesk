"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TableStatus } from "@prisma/client";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  MonitorSmartphone,
} from "lucide-react";
import { validateKioskTableAction } from "@/app/actions/kiosk";
import { Button } from "@/components/ui/button";
import { canUseTableForKiosk } from "@/lib/orders/table-occupancy";
import { getKioskTableHref } from "@/lib/kiosk-navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface KioskTableChoice {
  code: string;
  capacity: number;
  status: TableStatus;
}

interface KioskEntryFormProps {
  tables: KioskTableChoice[];
  tableLookupError?: boolean;
}

export function KioskEntryForm({
  tables,
  tableLookupError = false,
}: KioskEntryFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tableCode, setTableCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function submitTable(codeToValidate: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await validateKioskTableAction({
        tableCode: codeToValidate,
      });

      if (!result.success || !result.tableCode) {
        setErrorMessage(result.message);
        return;
      }

      router.push(getKioskTableHref(result.tableCode));
    });
  }

  return (
    <Card className="w-full max-w-lg border-border shadow-md">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
          <MonitorSmartphone className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold sm:text-3xl">
          Start Kiosk Order
        </CardTitle>
        <CardDescription>
          Enter your Table ID to browse the menu and place an order directly to
          the kitchen.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {tableLookupError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            Active table choices could not be loaded. You can still enter a
            table code and verify it with the server.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitTable(tableCode);
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="kiosk-table-id"
              className="block text-sm font-medium text-foreground"
            >
              Table ID
            </label>
            <input
              id="kiosk-table-id"
              type="text"
              value={tableCode}
              onChange={(e) => setTableCode(e.target.value.toUpperCase())}
              placeholder="Enter table code"
              autoComplete="off"
              className="flex h-14 w-full rounded-xl border border-border bg-background px-4 text-center font-mono text-xl font-bold uppercase tracking-widest text-foreground placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base"
            disabled={isPending || tableCode.trim().length === 0}
          >
            {isPending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Verifying Table...
              </>
            ) : (
              <>
                Continue to Menu
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </Button>
        </form>

        {tables.length > 0 && (
          <div className="space-y-2 border-t border-border pt-5">
            <p className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Select an Available Table
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {tables.map((table) => {
                const available = canUseTableForKiosk(true, table.status);
                const className = "premium-interactive flex min-h-14 flex-col items-center justify-center rounded-xl border border-border bg-secondary/50 px-2 py-2 text-foreground transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
                const cardContent = (
                  <>
                    <span className="font-mono text-sm font-bold">
                      {table.code}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {table.capacity} {table.capacity === 1 ? "seat" : "seats"}
                      {!available
                        ? ` · ${table.status.toLowerCase().replace(/_/g, " ")}`
                        : ""}
                    </span>
                  </>
                );

                if (available) {
                  return (
                    <Link
                      key={table.code}
                      href={getKioskTableHref(table.code)}
                      aria-label={`Choose available table ${table.code}, capacity ${table.capacity}`}
                      className={className}
                    >
                      {cardContent}
                    </Link>
                  );
                }

                return (
                  <button
                    key={table.code}
                    type="button"
                    disabled
                    className={`${className} cursor-not-allowed opacity-50 disabled:hover:transform-none`}
                  >
                    {cardContent}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
