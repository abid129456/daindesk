import Image from "next/image";
import type { DemoGalleryItem } from "@/data/demo-menu";

interface GallerySectionProps {
  items: DemoGalleryItem[];
}

export function GallerySection({ items }: GallerySectionProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Visual Preview (Placeholder Gallery)
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Inside DineDesk
        </h2>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <figure
            key={item.id}
            className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
          >
            <div className="aspect-[3/2] overflow-hidden border-b border-border bg-muted">
              <Image
                src={item.imageUrl}
                alt={item.title}
                width={600}
                height={400}
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </div>
            <figcaption className="p-4">
              <p className="text-sm font-semibold text-foreground">
                {item.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.caption}
              </p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
