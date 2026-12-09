import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentStaff } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect(staff.role === "CHEF" ? "/chef" : "/admin");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <LoginForm
        badge="Admin Access"
        title="Admin Sign In"
        description="Sign in with an active ADMIN account to manage DineDesk operations."
      />
      <p className="mt-6 text-sm text-muted-foreground">
        Kitchen staff?{" "}
        <Link
          href="/chef/login"
          className="font-medium text-primary hover:underline"
        >
          Go to Chef Login
        </Link>
      </p>
    </main>
  );
}
