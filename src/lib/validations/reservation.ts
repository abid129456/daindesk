import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;
const phoneRegex = /^[+\d\s()-]{7,20}$/;
const objectIdRegex = /^[a-f\d]{24}$/i;

export function parseReservationDateTime(
  dateStr: string,
  timeStr: string
): Date | null {
  if (!dateRegex.test(dateStr) || !timeRegex.test(timeStr)) {
    return null;
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  if (
    month < 1 || month > 12 ||
    day < 1 || day > 31 ||
    hour < 0 || hour > 23 ||
    minute < 0 || minute > 59
  ) {
    return null;
  }

  // Construct in the server's local timezone, matching the previous behavior
  // of parsing a timezone-free ISO date/time string.
  const combined = new Date(0);
  combined.setFullYear(year, month - 1, day);
  combined.setHours(hour, minute, 0, 0);

  // Date normalizes impossible dates (for example, February 30). Reject those
  // as well as local times that do not exist during a daylight-saving change.
  if (
    Number.isNaN(combined.getTime()) ||
    combined.getFullYear() !== year ||
    combined.getMonth() !== month - 1 ||
    combined.getDate() !== day ||
    combined.getHours() !== hour ||
    combined.getMinutes() !== minute
  ) {
    return null;
  }

  return combined;
}

export const createReservationSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be at most 100 characters"),
    customerEmail: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email("Please enter a valid email address")
      .transform((val) => val.toLowerCase()),
    customerPhone: z
      .string()
      .trim()
      .min(7, "Phone number must be at least 7 characters")
      .max(20, "Phone number must be at most 20 characters")
      .regex(phoneRegex, "Please enter a valid phone number"),
    reservationDate: z
      .string()
      .trim()
      .regex(dateRegex, "Please select a valid reservation date"),
    reservationTime: z
      .string()
      .trim()
      .regex(timeRegex, "Please select a valid reservation time"),
    partySize: z
      .number({ message: "Number of guests is required" })
      .int("Guest count must be a whole number")
      .min(1, "Minimum 1 guest is required")
      .max(20, "Maximum 20 guests per online reservation"),
    notes: z
      .string()
      .trim()
      .max(400, "Special requests must be at most 400 characters")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const dt = parseReservationDateTime(
      data.reservationDate,
      data.reservationTime
    );
    if (!dt) {
      ctx.addIssue({
        code: "custom",
        path: ["reservationDate"],
        message: "Invalid reservation date or time",
      });
      return;
    }

    if (dt.getTime() <= Date.now()) {
      ctx.addIssue({
        code: "custom",
        path: ["reservationDate"],
        message: "Reservation date and time must be in the future",
      });
    }
  });

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

export const adminReservationDecisionSchema = z.object({
  reservationId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid reservation ID"),
  action: z.enum(["APPROVE", "REJECT", "COMPLETE", "ASSIGN"]),
  tableId: z
    .string()
    .trim()
    .regex(objectIdRegex, "Invalid table selection")
    .optional(),
  rejectionReason: z
    .string()
    .trim()
    .max(300, "Rejection reason must be at most 300 characters")
    .optional()
    .or(z.literal("")),
}).superRefine((data, ctx) => {
  if ((data.action === "APPROVE" || data.action === "ASSIGN") && !data.tableId) {
    ctx.addIssue({
      code: "custom",
      path: ["tableId"],
      message: "Select an active table for this reservation.",
    });
  }
});

export type AdminReservationDecisionInput = z.infer<
  typeof adminReservationDecisionSchema
>;
