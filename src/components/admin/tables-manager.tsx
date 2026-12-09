"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TableStatus } from "@prisma/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Edit3, Loader2, Plus, Power, X } from "lucide-react";
import {
  createTableAction,
  setTableActiveAction,
  updateTableAction,
} from "@/app/actions/table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  tableInputSchema,
  type TableInput,
} from "@/lib/validations/table";
import { useForm } from "react-hook-form";

interface AdminTableRow {
  id: string;
  code: string;
  name: string | null;
  capacity: number;
  status: TableStatus;
  isActive: boolean;
}

interface TablesManagerProps {
  tables: AdminTableRow[];
  dbError?: boolean;
}

const TABLE_STATUSES = Object.values(TableStatus);

export function TablesManager({
  tables,
  dbError = false,
}: TablesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<AdminTableRow | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TableInput>({
    resolver: zodResolver(tableInputSchema),
    defaultValues: {
      code: "",
      name: "",
      capacity: 4,
      status: TableStatus.AVAILABLE,
      isActive: true,
    },
  });

  function openCreateForm() {
    setFeedback(null);
    setEditingTable(null);
    reset({
      code: "",
      name: "",
      capacity: 4,
      status: TableStatus.AVAILABLE,
      isActive: true,
    });
    setIsFormOpen(true);
  }

  function openEditForm(table: AdminTableRow) {
    setFeedback(null);
    setEditingTable(table);
    reset({
      code: table.code,
      name: table.name ?? "",
      capacity: table.capacity,
      status: table.status,
      isActive: table.isActive,
    });
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingTable(null);
  }

  function onSubmit(values: TableInput) {
    setFeedback(null);
    startTransition(async () => {
      const result = editingTable
        ? await updateTableAction(editingTable.id, values)
        : await createTableAction(values);

      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });

      if (result.success) {
        closeForm();
        router.refresh();
      }
    });
  }

  function toggleActive(table: AdminTableRow) {
    setFeedback(null);
    startTransition(async () => {
      const result = await setTableActiveAction({
        tableId: table.id,
        isActive: !table.isActive,
      });
      setFeedback({
        type: result.success ? "success" : "error",
        message: result.message,
      });
      if (result.success) router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Restaurant Tables
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage table codes, seating capacity, operational status, and kiosk access.
          </p>
        </div>
        <Button onClick={openCreateForm} size="sm" disabled={isPending}>
          <Plus className="h-4 w-4" />
          New Table
        </Button>
      </div>

      {dbError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>Unable to load restaurant tables. Check the database connection.</span>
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

      {isFormOpen && (
        <Card className="border-primary/30 shadow-md">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>{editingTable ? "Edit Table" : "Create Table"}</CardTitle>
              <CardDescription>
                Inactive tables and tables not marked AVAILABLE cannot be used for new kiosk orders.
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={closeForm}
              disabled={isPending}
              aria-label="Close form"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="table-code" className="block text-sm font-medium">
                    Table Code
                  </label>
                  <input
                    id="table-code"
                    type="text"
                    maxLength={12}
                    placeholder="e.g. T06"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("code")}
                  />
                  {errors.code && (
                    <p className="text-xs text-destructive">{errors.code.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="table-name" className="block text-sm font-medium">
                    Table Name (Optional)
                  </label>
                  <input
                    id="table-name"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Window Table"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="table-capacity" className="block text-sm font-medium">
                    Seating Capacity
                  </label>
                  <input
                    id="table-capacity"
                    type="number"
                    min={1}
                    step={1}
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("capacity", { valueAsNumber: true })}
                  />
                  {errors.capacity && (
                    <p className="text-xs text-destructive">{errors.capacity.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="table-status" className="block text-sm font-medium">
                    Operational Status
                  </label>
                  <select
                    id="table-status"
                    className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register("status")}
                  >
                    {TABLE_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                  {errors.status && (
                    <p className="text-xs text-destructive">{errors.status.message}</p>
                  )}
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  {...register("isActive")}
                />
                Active and eligible for kiosk use when status is AVAILABLE
              </label>
              {errors.isActive && (
                <p className="text-xs text-destructive">{errors.isActive.message}</p>
              )}
              <div className="flex justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isPending}
                  onClick={closeForm}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingTable ? "Save Changes" : "Create Table"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tables.length === 0 && !dbError ? (
        <Card>
          <CardContent className="py-14 text-center">
            <h2 className="text-lg font-semibold">No tables configured</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a table to enable kiosk ordering for it.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Capacity</th>
                  <th className="px-4 py-3 font-semibold">Operational Status</th>
                  <th className="px-4 py-3 font-semibold">State</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tables.map((table, index) => (
                  <tr key={table.id} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }} className="admin-row-enter hover:bg-muted/30">
                    <td className="px-4 py-3.5 font-mono font-semibold">{table.code}</td>
                    <td className="px-4 py-3.5">{table.name || "—"}</td>
                    <td className="px-4 py-3.5">{table.capacity} seats</td>
                    <td className="px-4 py-3.5">
                      {table.status.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          table.isActive
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-border bg-muted text-muted-foreground"
                        }`}
                      >
                        {table.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => openEditForm(table)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant={table.isActive ? "ghost" : "secondary"}
                          disabled={isPending}
                          onClick={() => toggleActive(table)}
                        >
                          {isPending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Power className="h-3.5 w-3.5" />
                          )}
                          {table.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
