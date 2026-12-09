"use server";

import { Prisma, ReservationStatus, TableStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth-helpers";
import { generateUniqueBookingId } from "@/lib/booking-id";
import { prisma } from "@/lib/prisma";
import {
  adminReservationDecisionSchema,
  createReservationSchema,
  parseReservationDateTime,
  type AdminReservationDecisionInput,
  type CreateReservationInput,
} from "@/lib/validations/reservation";
import { sendReservationEmail } from "@/server/services/email/reservation-email.service";
import { headers } from "next/headers";
import { isRateLimited } from "@/server/services/security/rate-limit.service";
import { reconcileTableOperationalStatus } from "@/server/services/tables/table-operations.service";
import {
  hasReservationTimeConflict,
  hasSufficientTableCapacity,
} from "@/lib/validations/reservation-rules";

export interface CreateReservationResult {
  success: boolean;
  message: string;
  bookingId?: string;
  status?: ReservationStatus;
  emailSent?: boolean;
}

export interface UpdateReservationResult {
  success: boolean;
  message: string;
  emailSent?: boolean;
}

class ReservationDecisionError extends Error {}

/**
 * Public guest action to submit a new table reservation.
 * Forces status = PENDING and generates a unique 5-char Booking ID.
 */
export async function createReservationAction(
  input: CreateReservationInput
): Promise<CreateReservationResult> {
  try {
    if (
      await isRateLimited({
        headers: await headers(),
        scope: "reservation-create",
        limit: 5,
        windowMs: 60 * 60 * 1000,
      })
    ) {
      return { success: false, message: "Too many reservation requests. Please try again later." };
    }

    const parsed = createReservationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message:
          parsed.error.issues[0]?.message ??
          "Please check your reservation details.",
      };
    }

    const data = parsed.data;
    const reservationAt = parseReservationDateTime(
      data.reservationDate,
      data.reservationTime
    );
    if (!reservationAt || reservationAt.getTime() <= Date.now()) {
      return {
        success: false,
        message: "Reservation date and time must be in the future.",
      };
    }

    let createdReservation: {
      bookingId: string;
      customerName: string;
      customerEmail: string;
      reservationAt: Date;
      partySize: number;
      status: ReservationStatus;
    } | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const bookingId = await generateUniqueBookingId();
      try {
        createdReservation = await prisma.reservation.create({
          data: {
            bookingId,
            customerName: data.customerName,
            customerEmail: data.customerEmail,
            customerPhone: data.customerPhone,
            partySize: data.partySize,
            reservationAt,
            status: ReservationStatus.PENDING,
            notes: data.notes || null,
          },
          select: {
            bookingId: true,
            customerName: true,
            customerEmail: true,
            reservationAt: true,
            partySize: true,
            status: true,
          },
        });
        break;
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002"
        ) {
          continue;
        }
        throw err;
      }
    }

    if (!createdReservation) {
      return {
        success: false,
        message: "Could not assign a unique Booking ID. Please try again.",
      };
    }

    const emailResult = await sendReservationEmail({
      to: createdReservation.customerEmail,
      customerName: createdReservation.customerName,
      bookingId: createdReservation.bookingId,
      reservationAt: createdReservation.reservationAt,
      partySize: createdReservation.partySize,
      status: "PENDING",
    });

    revalidatePath("/admin");
    revalidatePath("/admin/reservations");

    return {
      success: true,
      message: "Reservation request submitted successfully.",
      bookingId: createdReservation.bookingId,
      status: createdReservation.status,
      emailSent: emailResult.sent,
    };
  } catch (error) {
    console.error("Failed to create reservation:", error);
    return {
      success: false,
      message: "Unable to submit reservation right now. Please try again.",
    };
  }
}

/**
 * Admin-only action to approve, reject, or complete a reservation.
 */
export async function updateReservationStatusAction(
  input: AdminReservationDecisionInput
): Promise<UpdateReservationResult> {
  try {
    const admin = await requireAdminAction();

    const parsed = adminReservationDecisionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message:
          parsed.error.issues[0]?.message ?? "Invalid reservation update.",
      };
    }

    const { reservationId, action, rejectionReason, tableId } = parsed.data;

    const decision = await prisma.$transaction(async (tx) => {
      const existing = await tx.reservation.findUnique({
        where: { id: reservationId },
      });

      if (!existing) {
        return { success: false as const, message: "Reservation not found." };
      }

      if (action === "APPROVE" && existing.status !== ReservationStatus.PENDING) {
        return {
          success: false as const,
          message: "Only PENDING reservations can be approved.",
        };
      }
      if (action === "ASSIGN" && existing.status !== ReservationStatus.APPROVED) {
        return {
          success: false as const,
          message: "Only APPROVED reservations can be reassigned.",
        };
      }
      if (action === "REJECT" && existing.status !== ReservationStatus.PENDING) {
        return {
          success: false as const,
          message: "Only PENDING reservations can be rejected.",
        };
      }
      if (action === "COMPLETE" && existing.status !== ReservationStatus.APPROVED) {
        return {
          success: false as const,
          message: "Only APPROVED reservations can be marked COMPLETED.",
        };
      }

      let nextStatus = existing.status;
      let assignedTableId = existing.tableId;

      if (action === "APPROVE" || action === "ASSIGN") {
        const table = await tx.restaurantTable.findUnique({
          where: { id: tableId },
          select: {
            id: true,
            code: true,
            capacity: true,
            isActive: true,
            status: true,
            updatedAt: true,
          },
        });

        if (
          !table ||
          !table.isActive ||
          table.status === TableStatus.OUT_OF_SERVICE
        ) {
          throw new ReservationDecisionError(
            "The selected table is unavailable, inactive, or out of service. Refresh the page and choose another table."
          );
        }
        if (!hasSufficientTableCapacity(table.capacity, existing.partySize)) {
          throw new ReservationDecisionError(
            `Table ${table.code} seats ${table.capacity}; this reservation needs ${existing.partySize}. Choose a larger table.`
          );
        }

        // Serialize assignments to this table so concurrent approvals cannot both
        // pass the overlap check against the same transaction snapshot.
        const tableLockTimestamp = new Date(
          Math.max(Date.now(), table.updatedAt.getTime() + 1)
        );
        const tableWrite = await tx.restaurantTable.updateMany({
          where: {
            id: table.id,
            isActive: true,
            status: table.status,
            updatedAt: table.updatedAt,
          },
          data: { updatedAt: tableLockTimestamp },
        });
        if (tableWrite.count !== 1) {
          throw new ReservationDecisionError(
            "The selected table is no longer active. Refresh and choose another table."
          );
        }

        const reservationEnd = new Date(
          existing.reservationAt.getTime() + existing.durationMinutes * 60_000
        );
        const otherBookings = await tx.reservation.findMany({
          where: {
            id: { not: existing.id },
            tableId: table.id,
            status: ReservationStatus.APPROVED,
            reservationAt: { lt: reservationEnd },
          },
          select: {
            bookingId: true,
            reservationAt: true,
            durationMinutes: true,
          },
        });

        if (
          hasReservationTimeConflict(
            {
              reservationAt: existing.reservationAt,
              durationMinutes: existing.durationMinutes,
            },
            otherBookings
          )
        ) {
          throw new ReservationDecisionError(
            `Table ${table.code} already has an approved reservation during this time. Choose another table or time.`
          );
        }

        assignedTableId = table.id;
        if (action === "APPROVE") nextStatus = ReservationStatus.APPROVED;
      } else if (action === "REJECT") {
        nextStatus = ReservationStatus.REJECTED;
      } else if (action === "COMPLETE") {
        nextStatus = ReservationStatus.COMPLETED;
      }

      const update = await tx.reservation.updateMany({
        where: {
          id: existing.id,
          status: existing.status,
          ...(action === "ASSIGN" ? { tableId: existing.tableId } : {}),
        },
        data: {
          status: nextStatus,
          ...(action === "APPROVE" || action === "ASSIGN"
            ? { tableId: assignedTableId }
            : {}),
          ...(action === "REJECT"
            ? { rejectionReason: rejectionReason || null }
            : {}),
          ...(action === "APPROVE" || action === "REJECT"
            ? { reviewedById: admin.id, reviewedAt: new Date() }
            : {}),
        },
      });

      if (update.count !== 1) {
        throw new ReservationDecisionError(
          "This reservation changed while you were reviewing it. Refresh and try again."
        );
      }

      const affectedTableIds = new Set(
        [existing.tableId, assignedTableId].filter(
          (id): id is string => Boolean(id)
        )
      );
      for (const affectedTableId of affectedTableIds) {
        await reconcileTableOperationalStatus(tx, affectedTableId);
      }

      return {
        success: true as const,
        bookingId: existing.bookingId,
        customerName: existing.customerName,
        customerEmail: existing.customerEmail,
        reservationAt: existing.reservationAt,
        partySize: existing.partySize,
        status: nextStatus,
        previousTableId: existing.tableId,
        tableId: assignedTableId,
        rejectionReason:
          action === "REJECT" ? rejectionReason || null : existing.rejectionReason,
      };
    });

    if (!decision.success) return decision;

    let emailSent = false;
    if (action === "APPROVE" || action === "REJECT") {
      const emailResult = await sendReservationEmail({
        to: decision.customerEmail,
        customerName: decision.customerName,
        bookingId: decision.bookingId,
        reservationAt: decision.reservationAt,
        partySize: decision.partySize,
        status: action === "APPROVE" ? "APPROVED" : "REJECTED",
        rejectionReason: decision.rejectionReason,
      });
      emailSent = emailResult.sent;
    }

    revalidatePath("/admin");
    revalidatePath("/admin/reservations");
    revalidatePath("/admin/tables");
    revalidatePath("/kiosk");
    revalidatePath("/kiosk/[tableId]", "page");

    return {
      success: true,
      message:
        action === "ASSIGN"
          ? `Table assignment updated for reservation ${decision.bookingId}.`
          : `Reservation ${decision.bookingId} marked as ${decision.status}.`,
      emailSent,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Unauthorized:")) {
      return { success: false, message: error.message };
    }
    if (error instanceof ReservationDecisionError) {
      return { success: false, message: error.message };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return {
        success: false,
        message:
          "This reservation or table changed during approval. Refresh and check the table schedule before trying again.",
      };
    }
    console.error("Failed to update reservation status:", error);
    return {
      success: false,
      message: "Unable to update reservation status. Please try again.",
    };
  }
}
