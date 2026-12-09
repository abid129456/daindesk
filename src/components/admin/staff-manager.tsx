"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { UserRole } from "@prisma/client";
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  Loader2,
  KeyRound,
  Pencil,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  createChefAccountAction,
  resetStaffPasswordAction,
  setStaffActiveAction,
  updateStaffAccountAction,
} from "@/app/actions/staff";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createChefSchema,
  type CreateChefInput,
} from "@/lib/validations/staff";
import { PaginationControls } from "@/components/admin/pagination-controls";

export interface StaffAccountRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

interface StaffManagerProps {
  staffList: StaffAccountRow[];
  dbError?: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  query: { q: string };
}

export function StaffManager({
  staffList,
  dbError = false,
  page,
  totalPages,
  totalCount,
  query,
}: StaffManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [editing, setEditing] = useState<StaffAccountRow | null>(null);
  const [resetting, setResetting] = useState<StaffAccountRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateChefInput>({
    resolver: zodResolver(createChefSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  function onSubmit(values: CreateChefInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = await createChefAccountAction(values);
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        reset();
        router.refresh();
      }
    });
  }

  function showFeedback(success: boolean, message: string) {
    setFeedback({ type: success ? "success" : "error", message });
    if (success) router.refresh();
  }

  function saveStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const result = await updateStaffAccountAction({
        staffId: editing.id,
        name: editName,
        email: editEmail,
      });
      showFeedback(result.success, result.message);
      if (result.success) setEditing(null);
    });
  }

  function resetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetting) return;
    startTransition(async () => {
      const result = await resetStaffPasswordAction({
        staffId: resetting.id,
        password: newPassword,
        confirmPassword,
      });
      showFeedback(result.success, result.message);
      if (result.success) {
        setResetting(null);
        setNewPassword("");
        setConfirmPassword("");
      }
    });
  }

  function changeActive(member: StaffAccountRow) {
    const isActive = !member.isActive;
    if (!isActive && !window.confirm(`Deactivate ${member.name}'s account? They will lose access immediately.`)) return;
    startTransition(async () => {
      const result = await setStaffActiveAction({ staffId: member.id, isActive });
      showFeedback(result.success, result.message);
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Staff Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create active Chef accounts for the Kitchen Display System (`/chef/kitchen`).
        </p>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>
            Unable to load staff accounts from MongoDB. Check `DATABASE_URL` in
            `.env`.
          </span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            feedback.type === "success"
              ? "border-border bg-secondary text-secondary-foreground"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <Card>
        <form action="/admin/staff" method="get" className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input type="search" name="q" defaultValue={query.q} placeholder="Search staff name or email..." aria-label="Search staff" className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm" />
          </div>
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Create Chef Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              <ChefHat className="h-3.5 w-3.5 text-primary" />
              Role: CHEF
            </div>
            <CardTitle className="pt-1">Create Chef Account</CardTitle>
            <CardDescription>
              New accounts are created as active CHEF users. ADMIN accounts
              cannot be created from this form.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="chef-name"
                  className="block text-sm font-medium"
                >
                  Full Name
                </label>
                <input
                  id="chef-name"
                  type="text"
                  placeholder="e.g. Tariq Hasan"
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="chef-email"
                  className="block text-sm font-medium"
                >
                  Email Address
                </label>
                <input
                  id="chef-email"
                  type="email"
                  autoComplete="off"
                  placeholder="chef@yourdomain.com"
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="chef-password"
                  className="block text-sm font-medium"
                >
                  Password
                </label>
                <input
                  id="chef-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="chef-confirm-password"
                  className="block text-sm font-medium"
                >
                  Confirm Password
                </label>
                <input
                  id="chef-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Chef...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create Chef Account
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Staff List */}
        <Card className="overflow-hidden lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Staff Accounts ({totalCount})
            </CardTitle>
            <CardDescription>
              Update account details, access status, and passwords. Roles cannot be changed here.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            {(editing || resetting) && (
              <div className="border-b border-border bg-muted/20 p-4">
                {editing && (
                  <form onSubmit={saveStaff} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
                    <div className="space-y-1"><label htmlFor="edit-staff-name" className="text-xs font-medium">Name</label><input id="edit-staff-name" value={editName} onChange={(event) => setEditName(event.target.value)} required minLength={2} maxLength={80} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></div>
                    <div className="space-y-1"><label htmlFor="edit-staff-email" className="text-xs font-medium">Email</label><input id="edit-staff-email" type="email" value={editEmail} onChange={(event) => setEditEmail(event.target.value)} required className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></div>
                    <Button type="submit" disabled={isPending}>{isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}</Button>
                    <Button type="button" variant="outline" onClick={() => setEditing(null)}>Close</Button>
                  </form>
                )}
                {resetting && (
                  <form onSubmit={resetPassword} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
                    <div className="space-y-1"><label htmlFor="staff-new-password" className="text-xs font-medium">New password (12+ characters)</label><input id="staff-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={12} maxLength={100} required className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></div>
                    <div className="space-y-1"><label htmlFor="staff-confirm-password" className="text-xs font-medium">Confirm password</label><input id="staff-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" /></div>
                    <Button type="submit" disabled={isPending}>{isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reset password"}</Button>
                    <Button type="button" variant="outline" onClick={() => setResetting(null)}>Close</Button>
                  </form>
                )}
                <p className="mt-2 text-xs text-muted-foreground">The updated account must sign in again. Share a temporary password through a secure channel.</p>
              </div>
            )}
            {staffList.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                {query.q ? "No staff accounts match this search." : "No staff accounts found."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Name</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Role</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {staffList.map((member, index) => (
                      <tr key={member.id} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }} className="admin-row-enter hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium text-foreground">
                          {member.name}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {member.email}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                            {member.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => { setResetting(null); setEditing(member); setEditName(member.name); setEditEmail(member.email); }}><Pencil className="h-3.5 w-3.5" />Edit</Button>
                            <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => { setEditing(null); setResetting(member); setNewPassword(""); setConfirmPassword(""); }}><KeyRound className="h-3.5 w-3.5" />Reset password</Button>
                            {member.role === "CHEF" ? <Button type="button" size="sm" variant={member.isActive ? "secondary" : "outline"} disabled={isPending} onClick={() => changeActive(member)}>{isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : member.isActive ? "Deactivate" : "Activate"}</Button> : <span title="Admin roles and access are managed outside this Chef management form" className="inline-flex items-center gap-1 px-2 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />Protected</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              member.isActive
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {member.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <PaginationControls pathname="/admin/staff" page={page} totalPages={totalPages} query={query} />
    </div>
  );
}
