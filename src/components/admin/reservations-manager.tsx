"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ReservationStatus } from "@prisma/client";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Eye,
  Loader2,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { updateReservationStatusAction } from "@/app/actions/reservation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AdminReservationRow } from "@/types/reservation";
import { PaginationControls } from "@/components/admin/pagination-controls";

interface ReservationsManagerProps {
  reservations: AdminReservationRow[];
  activeTables: Array<{
    id: string;
    code: string;
    name: string | null;
    capacity: number;
  }>;
  dbError?: boolean;
  page: number;
  totalPages: number;
  query: { q: string; status: string };
}

const STATUS_BADGES: Record<ReservationStatus, string> = {
  PENDING: "bg-accent/20 text-foreground border-accent/40",
  APPROVED: "bg-secondary text-secondary-foreground border-border",
  REJECTED: "bg-destructive/10 text-destructive border-destructive/30",
  CANCELLED: "bg-muted text-muted-foreground border-border",
  COMPLETED: "bg-primary/10 text-primary border-primary/30",
};

export function ReservationsManager({
  reservations,
  activeTables,
  dbError = false,
  page,
  totalPages,
  query,
}: ReservationsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedReservation, setSelectedReservation] =
    useState<AdminReservationRow | null>(null);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filteredReservations = reservations;

  function handleDecision(
    reservationId: string,
    action: "APPROVE" | "REJECT" | "COMPLETE" | "ASSIGN",
    reason?: string,
    tableId?: string
  ) {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateReservationStatusAction({
        reservationId,
        action,
        rejectionReason: reason,
        tableId,
      });

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        setRejectingId(null);
        setRejectionReason("");
        if (selectedReservation?.id === reservationId) {
          setSelectedReservation(null);
        }
        router.refresh();
      }
    });
  }

  function openReservation(reservation: AdminReservationRow) {
    setSelectedReservation(reservation);
    setSelectedTableId(
      activeTables.find((table) => table.code === reservation.tableCode)?.id ??
        ""
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Reservations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review guest table requests, approve or reject pending bookings, and
          mark completed visits.
        </p>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Unable to load reservations from MongoDB. Check `DATABASE_URL` in
            `.env`.
          </span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            feedback.type === "success"
              ? "border-border bg-secondary text-secondary-foreground"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Search & Filter */}
      <Card>
        <form action="/admin/reservations" method="get" className="grid gap-3 p-6 sm:grid-cols-[2fr_1fr_auto]">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              name="q"
              defaultValue={query.q}
              placeholder="Search by Booking ID, customer name, email, or phone..."
              aria-label="Search reservations"
              className="flex h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <select
            name="status"
            aria-label="Filter by reservation status"
            defaultValue={query.status || "ALL"}
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <Button type="submit">Apply filters</Button>
        </form>
      </Card>

      {/* Detail Panel */}
      {selectedReservation && (
        <Card className="border-primary/40 shadow-md">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Booking ID: {selectedReservation.bookingId}
              </p>
              <CardTitle className="mt-1">
                {selectedReservation.customerName}
              </CardTitle>
              <CardDescription>
                Submitted{" "}
                {new Date(selectedReservation.createdAt).toLocaleString()}
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setSelectedReservation(null)}
              aria-label="Close reservation details"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-4 rounded-xl border border-border bg-muted/30 p-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="font-medium break-all">
                  {selectedReservation.customerEmail}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Phone</dt>
                <dd className="font-medium">
                  {selectedReservation.customerPhone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Reservation Time
                </dt>
                <dd className="font-medium">
                  {new Date(selectedReservation.reservationAt).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Guests</dt>
                <dd className="font-medium">
                  {selectedReservation.partySize} Guests
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Assigned Table</dt>
                <dd className="font-medium">
                  {selectedReservation.tableCode ?? "Not assigned"}
                </dd>
              </div>
            </dl>

            {(selectedReservation.status === ReservationStatus.PENDING ||
              selectedReservation.status === ReservationStatus.APPROVED) && (
              <div className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4">
                <div>
                  <h3 className="text-sm font-semibold">
                    {selectedReservation.status === ReservationStatus.PENDING
                      ? "Assign a table to approve"
                      : "Change assigned table"}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Table capacity must fit {selectedReservation.partySize} guests. Approved bookings cannot overlap.
                  </p>
                </div>
                {activeTables.length > 0 ? (
                  <select
                    aria-label="Select an active table"
                    value={selectedTableId}
                    onChange={(event) => setSelectedTableId(event.target.value)}
                    disabled={isPending}
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-md"
                  >
                    <option value="">Choose a table</option>
                    {activeTables.map((table) => (
                      <option key={table.id} value={table.id}>
                        {table.code}{table.name ? ` — ${table.name}` : ""} · {table.capacity} seats
                      </option>
                    ))}
                  </select>
                ) : (
                  <p role="alert" className="text-sm text-destructive">
                    No active tables are available. Activate a table before assigning this reservation.
                  </p>
                )}
                {selectedReservation.status === ReservationStatus.PENDING ? (
                  <Button
                    type="button"
                    disabled={isPending || !selectedTableId}
                    onClick={() =>
                      handleDecision(
                        selectedReservation.id,
                        "APPROVE",
                        undefined,
                        selectedTableId
                      )
                    }
                  >
                    {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Approve & Assign Table
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={
                      isPending ||
                      !selectedTableId ||
                      activeTables.find((table) => table.id === selectedTableId)
                        ?.code === selectedReservation.tableCode
                    }
                    onClick={() =>
                      handleDecision(
                        selectedReservation.id,
                        "ASSIGN",
                        undefined,
                        selectedTableId
                      )
                    }
                  >
                    {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Change Table
                  </Button>
                )}
              </div>
            )}

            {selectedReservation.notes && (
              <div className="rounded-lg border border-border bg-background p-3 text-sm">
                <p className="text-xs font-semibold text-muted-foreground">
                  Special Request
                </p>
                <p className="mt-1 text-foreground">
                  {selectedReservation.notes}
                </p>
              </div>
            )}

            {selectedReservation.rejectionReason && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <p className="text-xs font-semibold">Rejection Reason</p>
                <p className="mt-1">{selectedReservation.rejectionReason}</p>
              </div>
            )}

            {selectedReservation.reviewedByName && (
              <p className="text-xs text-muted-foreground">
                Reviewed by {selectedReservation.reviewedByName}
                {selectedReservation.reviewedAt
                  ? ` on ${new Date(
                      selectedReservation.reviewedAt
                    ).toLocaleString()}`
                  : ""}
              </p>
            )}
          </CardContent>
        </Card>
      )}
      {/* Reject Reason Modal/Inline Box */}
      {rejectingId && (
        <Card className="border-destructive/40 shadow-md">
          <CardHeader>
            <CardTitle className="text-base">Reject Reservation</CardTitle>
            <CardDescription>
              Optionally provide a reason to include in the customer email.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              rows={2}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Fully booked at requested time slot..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => {
                  setRejectingId(null);
                  setRejectionReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isPending}
                onClick={() =>
                  handleDecision(rejectingId, "REJECT", rejectionReason)
                }
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Rejection
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reservations Table */}
      {filteredReservations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <CalendarDays className="h-9 w-9 text-muted-foreground" />
            <h2 className="mt-3 text-lg font-semibold">
              No reservations found
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {reservations.length === 0
                ? "Guest reservations submitted on /reservation will appear here."
                : "No reservations match your current search or status filter."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Booking ID</th>
                  <th className="px-4 py-3 font-semibold">Guest</th>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Party</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredReservations.map((res, index) => (
                  <tr key={res.id} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }} className="admin-row-enter hover:bg-muted/30">
                    <td className="px-4 py-3.5 font-mono font-bold text-primary">
                      {res.bookingId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-foreground">
                        {res.customerName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {res.customerPhone} • {res.customerEmail}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {new Date(res.reservationAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">{res.partySize}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGES[res.status]
                        }`}
                      >
                        {res.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openReservation(res)}
                          aria-label={`View details for ${res.bookingId}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>

                        {res.status === "PENDING" && (
                          <>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={isPending}
                              onClick={() => {
                                setRejectingId(res.id);
                                setRejectionReason("");
                              }}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
                        )}

                        {res.status === "APPROVED" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={isPending}
                            onClick={() => handleDecision(res.id, "COMPLETE")}
                          >
                            Mark Completed
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <PaginationControls pathname="/admin/reservations" page={page} totalPages={totalPages} query={query} />
    </div>
  );
}
