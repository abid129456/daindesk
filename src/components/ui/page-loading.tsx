export function PageLoading({
  label,
}: {
  label: string;
}) {
  return (
    <main role="status" aria-label={`Loading ${label}`} aria-busy="true" className="mx-auto min-h-[60vh] max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="h-20 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-56 animate-pulse rounded-xl border border-border bg-card" />
        ))}
      </div>
    </main>
  );
}
