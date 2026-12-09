import type { ReservationStatus } from "@prisma/client";

export interface AdminReservationRow {
  id: string;
  bookingId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  partySize: number;
  reservationAt: string;
  durationMinutes: number;
  status: ReservationStatus;
  notes: string | null;
  rejectionReason: string | null;
  tableCode: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
}
