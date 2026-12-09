import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentStaff } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect(staff.role === "CHEF" ? "/chef" : "/admin");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <LoginForm
        badge="DineDesk Staff Portal"
        title="Staff Sign In"
        description="Sign in with your DineDesk ADMIN or CHEF credentials."
      />
      <p className="mt-6 text-sm text-muted-foreground">
        Customer?{" "}
        <Link href="/" className="font-medium text-primary hover:underline">
          Return to public menu & kiosk
        </Link>
      </p>
    </main>
  );
}
