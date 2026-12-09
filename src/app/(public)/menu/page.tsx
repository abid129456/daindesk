import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MenuBrowser } from "@/components/public/menu-browser";
import { Button } from "@/components/ui/button";
import { getPublicMenuData } from "@/server/services/menu/public-menu.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "Browse DineDesk food categories, dishes, variants, and BDT pricing.",
};

interface MenuPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function MenuPage({ searchParams }: MenuPageProps) {
  const { category } = await searchParams;
  const { categories, items, dbError } = await getPublicMenuData();

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-8 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            DineDesk Kitchen
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Our Menu
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Browse the restaurant&apos;s current menu and prices. To place an
            order, continue to an available table in the self-service kiosk.
          </p>
        </div>

        <Button asChild>
          <Link href="/kiosk">
            Order Now at Kiosk
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="mt-8">
        <MenuBrowser
          categories={categories}
          items={items}
          initialCategory={category}
          dbError={dbError}
        />
      </div>
    </section>
  );
}
