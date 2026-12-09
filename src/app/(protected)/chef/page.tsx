import { redirect } from "next/navigation";
import { requireChef } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function ChefWorkspacePage() {
  await requireChef();
  redirect("/chef/kitchen");
}
