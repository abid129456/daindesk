export default function AdminStaffLoading() {
  return (
    <div role="status" aria-label="Loading staff" className="mx-auto max-w-6xl space-y-5">
      <div className="h-9 w-56 animate-pulse rounded bg-muted" />
      <div className="h-20 animate-pulse rounded-xl bg-muted" />
      <div className="h-80 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
