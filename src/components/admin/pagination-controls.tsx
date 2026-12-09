import Link from "next/link";
import { Button } from "@/components/ui/button";

interface PaginationControlsProps {
  pathname: string;
  page: number;
  totalPages: number;
  query?: Record<string, string | undefined>;
}

export function PaginationControls({
  pathname,
  page,
  totalPages,
  query = {},
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  function href(targetPage: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) params.set(key, value);
    }
    params.set("page", String(targetPage));
    return `${pathname}?${params.toString()}`;
  }

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
      <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
      <div className="flex gap-2">
        {page > 1 ? <Button asChild size="sm" variant="outline"><Link href={href(page - 1)}>Previous</Link></Button> : <Button size="sm" variant="outline" disabled>Previous</Button>}
        {page < totalPages ? <Button asChild size="sm" variant="outline"><Link href={href(page + 1)}>Next</Link></Button> : <Button size="sm" variant="outline" disabled>Next</Button>}
      </div>
    </nav>
  );
}
