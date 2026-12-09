import Link from "next/link";
import { AlertCircle, UtensilsCrossed } from "lucide-react";
import { OrderTrackerView } from "@/components/tracking/order-tracker-view";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getPublicOrderByToken } from "@/server/services/orders/public-tracking.service";
import type { PublicTrackedOrder } from "@/types/tracking";

export const dynamic = "force-dynamic";

interface TrackOrderPageProps {
  params: Promise<{ token: string }>;
}

export default async function TrackOrderPage({ params }: TrackOrderPageProps) {
  const { token } = await params;
  const decodedToken = decodeURIComponent(token).trim();

  let order: PublicTrackedOrder | null = null;
  let dbError = false;

  try {
    order = await getPublicOrderByToken(decodedToken);
  } catch (error) {
    console.error("Order tracking lookup error:", error);
    dbError = true;
  }

  if (dbError || !order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <Card className="w-full max-w-md text-center shadow-md">
          <CardHeader>
            <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
            <CardTitle className="pt-2">
              {dbError ? "Tracking Unavailable" : "Order Not Found"}
            </CardTitle>
            <CardDescription>
              {dbError
                ? "Unable to reach the database right now."
                : "This tracking link is invalid or no matching order was found."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/kiosk">Return to Kiosk</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UtensilsCrossed className="h-4 w-4" />
            </span>
            <span>DineDesk Order Tracker</span>
          </Link>
          <Button asChild variant="outline" size="sm">
            <Link href="/kiosk">Kiosk</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <OrderTrackerView token={decodedToken} initialOrder={order} />
      </main>
    </div>
  );
}
