import Link from "next/link";
import { ArrowRight, UtensilsCrossed } from "lucide-react";
import { MenuCard } from "@/components/public/menu-card";
import { Button } from "@/components/ui/button";
import type { PublicMenuItem } from "@/types/menu";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

interface FeaturedMenuProps {
  items: PublicMenuItem[];
}

export function FeaturedMenu({ items }: FeaturedMenuProps) {
  return (
    <section className="border-y border-border bg-secondary/25  max-w-6xl mx-auto">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Chef Highlights
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Featured Dishes
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Signature dishes from our kitchen. Prices shown in BDT.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/menu">
              Browse All Items
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No featured dishes published yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Mark items as featured in the Admin Dashboard to highlight them
              here.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <ScrollReveal key={item.id} delay={items.indexOf(item) * 65}>
                <MenuCard item={item} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
