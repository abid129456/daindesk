import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

const ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ORDER_NUMBER_LENGTH = 5;

/**
 * Generates a cryptographically random 5-character alphanumeric Order Number.
 */
export function generateOrderNumber(): string {
  const bytes = crypto.randomBytes(ORDER_NUMBER_LENGTH);
  let code = "";
  for (let i = 0; i < ORDER_NUMBER_LENGTH; i++) {
    code += ORDER_ALPHABET[bytes[i] % ORDER_ALPHABET.length];
  }
  return code;
}

/**
 * Generates an Order Number verified unique in MongoDB before saving.
 */
export async function generateUniqueOrderNumber(
  maxAttempts = 10
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = generateOrderNumber();
    const existing = await prisma.order.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }
  throw new Error("Unable to generate a unique Order Number. Please try again.");
}

/**
 * Generates a cryptographically secure random tracking token for /track/[token].
 */
export function generateTrackingToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Hashes a plaintext tracking token with SHA-256 for database storage and lookup.
 */
export function hashTrackingToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
