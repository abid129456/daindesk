import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/utils";
import { hashTrackingToken } from "@/lib/order-tokens";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface KioskConfirmationPageProps {
  params: Promise<{ token: string }>;
}

export default async function KioskConfirmationPage({
  params,
}: KioskConfirmationPageProps) {
  const { token } = await params;
  const order = await prisma.order.findUnique({
    where: { trackingTokenHash: hashTrackingToken(token) },
    select: {
      orderNumber: true,
      tableCodeSnapshot: true,
      totalAmount: true,
      currency: true,
    },
  });

  if (!order) notFound();

  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <Card className="border-primary/30 shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <CardTitle className="pt-2 text-2xl sm:text-3xl">
            Order Placed
          </CardTitle>
          <CardDescription>
            Table {order.tableCodeSnapshot} · Please pay Cash at the counter when called.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-xl border border-border bg-secondary/40 p-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Your Order Number
            </p>
            <p className="mt-1 font-mono text-4xl font-bold tracking-widest text-primary">
              {order.orderNumber}
            </p>
            <p className="mt-2 text-sm font-semibold text-foreground">
              Total Due (Cash at Counter): {formatBdt(order.totalAmount)}
            </p>
          </div>
          <Button asChild size="lg" className="h-12 w-full text-base">
            <Link href={`/track/${encodeURIComponent(token)}`}>
              Track Order Status
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 w-full">
            <Link href="/kiosk">Start New Order</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
