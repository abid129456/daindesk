import type { Metadata } from "next";
import { CalendarDays, CheckCircle2, ClipboardCheck } from "lucide-react";
import { ReservationForm } from "@/components/public/reservation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

export const metadata: Metadata = {
  title: "Table Reservation",
  description:
    "Request a table reservation and receive a booking ID for tracking the request.",
};

export default function ReservationPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-5">
        <ScrollReveal className="space-y-6 lg:col-span-2" direction="right">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              DineDesk Reservations
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              Request a Table
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Send a reservation request with your preferred date, time, and
              party size. Staff review the request before confirming a table.
            </p>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                What happens next
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>Choose a future date and time and submit your request.</span></p>
              <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>You receive a booking ID. Staff check table capacity and availability before approval.</span></p>
              <p className="text-xs">Email updates are sent only when email delivery is configured by the restaurant.</p>
            </CardContent>
          </Card>
        </ScrollReveal>

        <ScrollReveal className="lg:col-span-3" direction="left" delay={90}>
          <ReservationForm />
        </ScrollReveal>
      </div>
    </section>
  );
}
