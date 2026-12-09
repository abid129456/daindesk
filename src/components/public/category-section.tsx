import Link from "next/link";
import { ArrowRight, Flame, Salad, Sparkles, Utensils } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PublicMenuCategory } from "@/types/menu";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

interface CategorySectionProps {
  categories: PublicMenuCategory[];
}

const CATEGORY_ICONS = [Salad, Utensils, Flame, Sparkles];

export function CategorySection({ categories }: CategorySectionProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Browse by Category
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Popular Menu Categories
          </h2>
        </div>
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          View full menu
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {categories.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            Menu categories are being prepared.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Active categories added in the Admin Dashboard will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category, idx) => {
            const Icon = CATEGORY_ICONS[idx % CATEGORY_ICONS.length];
            return (
              <ScrollReveal key={category.id} delay={idx * 70}>
                <Link
                  href={`/menu?category=${category.slug}`}
                  className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {category.itemCount}{" "}
                          {category.itemCount === 1 ? "Item" : "Items"}
                        </span>
                      </div>
                      <CardTitle className="pt-2 text-base group-hover:text-primary">
                        {category.name}
                      </CardTitle>
                      <CardDescription>
                        {category.description ||
                          "Explore dishes in this category."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        Explore items <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
