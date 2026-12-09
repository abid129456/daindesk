import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

// Unambiguous uppercase alphanumeric characters (excludes 0/O, 1/I)
const BOOKING_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const BOOKING_ID_LENGTH = 5;

/**
 * Generates a cryptographically random 5-character alphanumeric Booking ID.
 */
export function generateBookingId(): string {
  const bytes = crypto.randomBytes(BOOKING_ID_LENGTH);
  let result = "";
  for (let i = 0; i < BOOKING_ID_LENGTH; i++) {
    result += BOOKING_ALPHABET[bytes[i] % BOOKING_ALPHABET.length];
  }
  return result;
}

/**
 * Generates a Booking ID verified to be unique in MongoDB before saving.
 */
export async function generateUniqueBookingId(
  maxAttempts = 10
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = generateBookingId();
    const existing = await prisma.reservation.findUnique({
      where: { bookingId: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }
  throw new Error("Unable to generate a unique Booking ID. Please try again.");
}
