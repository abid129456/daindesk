export default function AdminReservationsLoading() {
  return (
    <div role="status" aria-label="Loading reservations" className="mx-auto max-w-6xl space-y-5">
      <div className="h-9 w-48 animate-pulse rounded bg-muted" />
      <div className="h-20 animate-pulse rounded-xl bg-muted" />
      <div className="h-80 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
