import bcrypt from "bcryptjs";
import { PrismaClient, TableStatus, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_TABLES = [
  { code: "T01", name: "Table 1", capacity: 4 },
  { code: "T02", name: "Table 2", capacity: 4 },
  { code: "T03", name: "Table 3", capacity: 6 },
  { code: "T04", name: "Table 4", capacity: 2 },
  { code: "T05", name: "Table 5", capacity: 6 },
] as const;

async function seedAdmin() {
  const name = process.env.SEED_ADMIN_NAME?.trim();
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "Missing required environment variables: SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD must all be set."
    );
  }

  if (password.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    },
    create: {
      name,
      email,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  console.log(
    `Seeded initial ADMIN account: ${admin.email} (role=${admin.role}, active=${admin.isActive})`
  );
}

async function seedTables() {
  for (const table of DEFAULT_TABLES) {
    const record = await prisma.restaurantTable.upsert({
      where: { code: table.code },
      update: {},
      create: {
        code: table.code,
        name: table.name,
        capacity: table.capacity,
        status: TableStatus.AVAILABLE,
        isActive: true,
      },
      select: {
        code: true,
        name: true,
        capacity: true,
        status: true,
        isActive: true,
      },
    });

    console.log(
      `Ensured table ${record.code} (${record.name}, capacity=${record.capacity}, status=${record.status}, active=${record.isActive})`
    );
  }
}

async function main() {
  await seedAdmin();
  await seedTables();
}

main()
  .catch((error) => {
    console.error("Seed failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
