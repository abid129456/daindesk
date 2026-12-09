import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentStaff } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function ChefLoginPage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect(staff.role === "CHEF" ? "/chef" : "/admin");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <LoginForm
        badge="Chef KDS Access"
        title="Chef Sign In"
        description="Sign in with an active CHEF account to access the Kitchen Display System."
      />
      <p className="mt-6 text-sm text-muted-foreground">
        Restaurant manager?{" "}
        <Link
          href="/admin/login"
          className="font-medium text-primary hover:underline"
        >
          Go to Admin Login
        </Link>
      </p>
    </main>
  );
}
