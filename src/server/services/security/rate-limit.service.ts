import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

let ttlIndexPromise: Promise<unknown> | null = null;

async function ensureRateLimitTtlIndex() {
  if (!ttlIndexPromise) {
    ttlIndexPromise = prisma.$runCommandRaw({
      createIndexes: "dinedesk_rate_limits",
      indexes: [
        {
          key: { expiresAt: 1 },
          name: "dinedesk_rate_limit_ttl",
          expireAfterSeconds: 0,
        },
      ],
    });
  }
  await ttlIndexPromise;
}

/**
 * Mongo-backed fixed-window limiter shared across app instances. IP addresses
 * are hashed before persistence; the trusted reverse proxy must overwrite the
 * forwarding headers in production.
 */
export async function isRateLimited(input: {
  headers: Headers;
  scope: string;
  limit: number;
  windowMs: number;
}): Promise<boolean> {
  await ensureRateLimitTtlIndex();

  const realIp = input.headers.get("x-real-ip")?.trim();
  const forwardedIp = input.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const clientAddress = realIp || forwardedIp || "unknown";
  const key = createHash("sha256")
    .update(`${input.scope}:${clientAddress}`)
    .digest("hex");
  const bucket = Math.floor(Date.now() / input.windowMs);

  const response = await prisma.$runCommandRaw({
    findAndModify: "dinedesk_rate_limits",
    query: { _id: key },
    update: [
      {
        $set: {
          bucket,
          hits: {
            $cond: [
              { $eq: ["$bucket", bucket] },
              { $add: [{ $ifNull: ["$hits", 0] }, 1] },
              1,
            ],
          },
          expiresAt: { $add: ["$$NOW", input.windowMs * 3] },
        },
      },
    ],
    upsert: true,
    new: true,
  });

  const result = response as unknown as {
    value?: { hits?: number } | null;
  };
  if (typeof result.value?.hits !== "number") {
    throw new Error("Rate limiter returned an invalid database response.");
  }
  return result.value.hits > input.limit;
}
