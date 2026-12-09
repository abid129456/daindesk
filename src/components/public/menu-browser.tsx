"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Search, UtensilsCrossed, X } from "lucide-react";
import { MenuCard } from "@/components/public/menu-card";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import type { PublicMenuCategory, PublicMenuItem } from "@/types/menu";

interface MenuBrowserProps {
  categories: PublicMenuCategory[];
  items: PublicMenuItem[];
  initialCategory?: string;
  dbError?: boolean;
}

export function MenuBrowser({
  categories,
  items,
  initialCategory = "all",
  dbError = false,
}: MenuBrowserProps) {
  const validInitial =
    initialCategory === "all" ||
    categories.some((c) => c.slug === initialCategory)
      ? initialCategory
      : "all";

  const [selectedCategory, setSelectedCategory] = useState<string>(validInitial);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categorySlug === selectedCategory;
      const matchesSearch =
        query.length === 0 ||
        item.name.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchQuery]);

  function handleCategoryChange(slug: string) {
    setSelectedCategory(slug);
  }

  function handleReset() {
    setSearchQuery("");
    setSelectedCategory("all");
  }

  return (
    <div className="space-y-8">
      {/* Search & Category Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes, ingredients, or categories..."
            aria-label="Search menu items"
            className="flex h-11 w-full rounded-lg border border-border bg-background pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Menu Categories"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "all"}
            onClick={() => handleCategoryChange("all")}
            className={`category-chip ${selectedCategory === "all" ? "category-chip-active" : ""} rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              selectedCategory === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.slug}
              onClick={() => handleCategoryChange(cat.slug)}
              className={`category-chip ${selectedCategory === cat.slug ? "category-chip-active" : ""} rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                selectedCategory === cat.slug
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {dbError && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 px-6 py-12 text-center"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <h3 className="mt-3 text-base font-semibold text-foreground">
            Unable to load menu from database
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Please ensure MongoDB is connected and try refreshing the page.
          </p>
        </div>
      )}

      {/* Empty State */}
      {!dbError && filteredItems.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center">
          <UtensilsCrossed className="h-9 w-9 text-muted-foreground" />
          <h3 className="mt-3 text-lg font-semibold text-foreground">
            {items.length === 0
              ? "Menu is currently empty"
              : "No matching dishes found"}
          </h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {items.length === 0
              ? "Dishes added by the restaurant admin will appear here automatically."
              : "Try adjusting your search keywords or switching back to all menu categories."}
          </p>
          {items.length > 0 && (
            <Button onClick={handleReset} variant="outline" className="mt-5">
              Show All Dishes
            </Button>
          )}
        </div>
      )}

      {/* Menu Grid */}
      {!dbError && filteredItems.length > 0 && (
        <div className="space-y-4">
          <p className="text-xs font-medium text-muted-foreground">
            Showing {filteredItems.length}{" "}
            {filteredItems.length === 1 ? "dish" : "dishes"}
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item, index) => (
              <ScrollReveal key={item.id} delay={Math.min(index, 6) * 55}>
                <MenuCard item={item} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
