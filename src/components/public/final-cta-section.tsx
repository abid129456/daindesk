import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FinalCtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-primary p-8 text-primary-foreground shadow-sm sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to Order at Your Table?
          </h2>
          <p className="text-sm text-primary-foreground/90 sm:text-base">
            Launch our shared kiosk interface to select your table, customize
            variants, and send your order straight to the kitchen.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary" size="lg">
            <Link href="/kiosk">
              Order Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
          >
            <Link href="/menu">View Menu</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
