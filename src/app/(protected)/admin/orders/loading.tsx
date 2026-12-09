export default function AdminOrdersLoading() {
  return (
    <div role="status" aria-label="Loading orders" className="mx-auto max-w-6xl space-y-5">
      <div className="h-9 w-40 animate-pulse rounded bg-muted" />
      <div className="h-20 animate-pulse rounded-xl bg-muted" />
      <div className="h-80 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
