"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Users,
} from "lucide-react";
import { createReservationAction } from "@/app/actions/reservation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createReservationSchema,
  type CreateReservationInput,
} from "@/lib/validations/reservation";

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ReservationForm() {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    bookingId: string;
    status: string;
    customerName: string;
    reservationDate: string;
    reservationTime: string;
    partySize: number;
    emailSent?: boolean;
  } | null>(null);

  const todayStr = getTodayDateString();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateReservationInput>({
    resolver: zodResolver(createReservationSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      reservationDate: todayStr,
      reservationTime: "19:00",
      partySize: 2,
      notes: "",
    },
  });

  function onSubmit(values: CreateReservationInput) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await createReservationAction(values);
      if (!result.success || !result.bookingId) {
        setErrorMessage(result.message);
        return;
      }

      setConfirmation({
        bookingId: result.bookingId,
        status: result.status ?? "PENDING",
        customerName: values.customerName,
        reservationDate: values.reservationDate,
        reservationTime: values.reservationTime,
        partySize: values.partySize,
        emailSent: result.emailSent,
      });
      reset();
    });
  }

  if (confirmation) {
    return (
      <Card className="border-primary/30 shadow-md">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <CardTitle className="pt-2 text-2xl">
            Reservation Request Submitted
          </CardTitle>
          <CardDescription>
            Save your Booking ID below. Our team will review your request
            shortly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-xl border border-border bg-secondary/40 p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Your Booking ID
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-primary">
              {confirmation.bookingId}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-card px-3 py-0.5 text-xs font-semibold text-foreground shadow-sm">
              Status: {confirmation.status}
            </span>
          </div>

          <dl className="grid gap-3 rounded-xl border border-border bg-background p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Guest Name</dt>
              <dd className="font-medium text-foreground">
                {confirmation.customerName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Party Size</dt>
              <dd className="font-medium text-foreground">
                {confirmation.partySize}{" "}
                {confirmation.partySize === 1 ? "Guest" : "Guests"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Date</dt>
              <dd className="font-medium text-foreground">
                {confirmation.reservationDate}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Time</dt>
              <dd className="font-medium text-foreground">
                {confirmation.reservationTime}
              </dd>
            </div>
          </dl>

          <p className="text-center text-xs text-muted-foreground">
            {confirmation.emailSent
              ? "A confirmation email has been sent to your email address."
              : "Email notifications are currently skipped in this environment, so please keep your Booking ID."}
          </p>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setConfirmation(null)}
          >
            Make Another Reservation
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-md">
      <CardHeader>
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          <CalendarDays className="h-3.5 w-3.5 text-primary" />
          Guest Table Booking
        </div>
        <CardTitle className="pt-1 text-2xl">Reserve a Table</CardTitle>
        <CardDescription>
          No account required. Submit your preferred date and time and receive
          a 5-character Booking ID.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="res-name"
              className="block text-sm font-medium text-foreground"
            >
              Full Name
            </label>
            <input
              id="res-name"
              type="text"
              placeholder="e.g. Ayesha Rahman"
              className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register("customerName")}
            />
            {errors.customerName && (
              <p className="text-xs text-destructive">
                {errors.customerName.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="res-email"
                className="block text-sm font-medium text-foreground"
              >
                Email Address
              </label>
              <input
                id="res-email"
                type="email"
                placeholder="guest@example.com"
                className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("customerEmail")}
              />
              {errors.customerEmail && (
                <p className="text-xs text-destructive">
                  {errors.customerEmail.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="res-phone"
                className="block text-sm font-medium text-foreground"
              >
                Phone Number
              </label>
              <input
                id="res-phone"
                type="tel"
                placeholder="+880 1XXX-XXXXXX"
                className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("customerPhone")}
              />
              {errors.customerPhone && (
                <p className="text-xs text-destructive">
                  {errors.customerPhone.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="res-date"
                className="block text-sm font-medium text-foreground"
              >
                Date
              </label>
              <input
                id="res-date"
                type="date"
                min={todayStr}
                className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("reservationDate")}
              />
              {errors.reservationDate && (
                <p className="text-xs text-destructive">
                  {errors.reservationDate.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="res-time"
                className="block text-sm font-medium text-foreground"
              >
                Time
              </label>
              <input
                id="res-time"
                type="time"
                className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register("reservationTime")}
              />
              {errors.reservationTime && (
                <p className="text-xs text-destructive">
                  {errors.reservationTime.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="res-guests"
                className="block text-sm font-medium text-foreground"
              >
                Guests
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="res-guests"
                  type="number"
                  min={1}
                  max={20}
                  className="flex h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("partySize", { valueAsNumber: true })}
                />
              </div>
              {errors.partySize && (
                <p className="text-xs text-destructive">
                  {errors.partySize.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="res-notes"
              className="block text-sm font-medium text-foreground"
            >
              Special Request (Optional)
            </label>
            <textarea
              id="res-notes"
              rows={3}
              placeholder="High chair, window seating, dietary notes..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register("notes")}
            />
            {errors.notes && (
              <p className="text-xs text-destructive">{errors.notes.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting Request...
              </>
            ) : (
              "Request Reservation"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
