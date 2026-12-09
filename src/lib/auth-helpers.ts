import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { StaffRole } from "@/types";
import { isCurrentStaffSession } from "@/lib/auth/staff-session";

export interface AuthenticatedStaff {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
}

/**
 * Reusable server-side authentication helper.
 * Returns the authenticated staff member if session is valid and user is active, else null.
 */
export async function getCurrentStaff(): Promise<AuthenticatedStaff | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      updatedAt: true,
    },
  });

  if (!dbUser || !isCurrentStaffSession(session.user.staffUpdatedAt, dbUser)) {
    return null;
  }

  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: dbUser.role,
  };
}

/**
 * Requires any active authenticated staff member (ADMIN or CHEF).
 */
export async function requireStaff(
  loginPath = "/login"
): Promise<AuthenticatedStaff> {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(loginPath);
  }
  return staff;
}

/**
 * Requires an active ADMIN user. Redirects unauthenticated users to /admin/login
 * and non-ADMIN staff to their workspace.
 */
export async function requireAdmin(): Promise<AuthenticatedStaff> {
  const staff = await requireStaff("/admin/login");
  if (staff.role !== "ADMIN") {
    redirect("/chef");
  }
  return staff;
}

/**
 * Requires an active CHEF user. Redirects unauthenticated users to /chef/login
 * and non-CHEF staff to their workspace.
 */
export async function requireChef(): Promise<AuthenticatedStaff> {
  const staff = await requireStaff("/chef/login");
  if (staff.role !== "CHEF") {
    redirect("/admin");
  }
  return staff;
}

/**
 * Authorization guard for Server Actions and API mutations.
 * Throws an error instead of redirecting if the caller is not an active ADMIN.
 */
export async function requireAdminAction(): Promise<AuthenticatedStaff> {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "ADMIN") {
    throw new Error("Unauthorized: Active ADMIN privileges are required.");
  }
  return staff;
}

/**
 * Authorization guard for Chef Server Actions and API mutations.
 * Throws an error instead of redirecting if the caller is not an active CHEF.
 */
export async function requireChefAction(): Promise<AuthenticatedStaff> {
  const staff = await getCurrentStaff();
  if (!staff || staff.role !== "CHEF") {
    throw new Error("Unauthorized: Active CHEF privileges are required.");
  }
  return staff;
}
