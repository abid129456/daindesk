import type { ReactNode } from "react";
import { requireChef } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function ChefProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireChef();
  return <>{children}</>;
}
