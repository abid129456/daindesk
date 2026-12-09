import Link from "next/link";
import { CalendarDays, ClipboardCheck, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ContactSection() {
  return (
    <section id="contact" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Reservations and ordering</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Choose how to get started</h2>
            <p className="mt-2 text-sm text-muted-foreground">Restaurant contact details and opening hours are not configured in DineDesk yet.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><CalendarDays className="h-4 w-4 text-primary" />Reservation requests</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">Submit a preferred date, time, and party size. Staff review the request and assign an available table.</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><UtensilsCrossed className="h-4 w-4 text-primary" />Table kiosk</CardTitle></CardHeader>
              <CardContent className="text-sm text-muted-foreground">Choose an available table, add items from the active menu, and place a cash-at-counter order.</CardContent>
            </Card>
          </div>
        </div>
        <Card id="reservation" className="lg:col-span-2">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary"><ClipboardCheck className="h-5 w-5" /></div>
            <CardTitle className="pt-2">Reservation Requests</CardTitle>
            <CardDescription>Each submitted request receives a booking ID. Staff review the request before it is approved.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border bg-muted/60 p-3.5 text-xs leading-relaxed text-muted-foreground">Email notifications are sent only when the restaurant has configured its email provider.</div>
            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
              <Button asChild className="w-full"><Link href="/reservation">Request a Table</Link></Button>
              <Button asChild variant="outline" className="w-full"><Link href="/kiosk">Order at a Table</Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
