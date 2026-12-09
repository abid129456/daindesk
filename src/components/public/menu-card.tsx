import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/lib/utils";
import type { PublicMenuItem } from "@/types/menu";

interface MenuCardProps {
  item: PublicMenuItem;
}

export function MenuCard({ item }: MenuCardProps) {
  const unavailable = !item.isAvailable || item.isSoldOut;
  const imageSrc = item.imageUrl || "/images/dish-placeholder.svg";

  return (
    <Card className="menu-card flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[3/2] w-full overflow-hidden border-b border-border bg-muted">
        <Image
          src={imageSrc}
          alt={item.name}
          width={600}
          height={400}
          className="image-zoom h-full w-full object-cover"
        />
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${
            unavailable
              ? "bg-destructive text-destructive-foreground"
              : "bg-card/95 text-foreground"
          }`}
        >
          {item.isSoldOut
            ? "Sold Out"
            : item.isAvailable
              ? "Available"
              : "Unavailable"}
        </span>
      </div>

      <CardHeader className="flex-1 space-y-2 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-primary">
              {item.categoryName}
            </p>
            <CardTitle className="mt-1 text-lg">{item.name}</CardTitle>
          </div>
          <span className="shrink-0 rounded-lg bg-secondary px-2.5 py-1 text-sm font-bold text-secondary-foreground">
            {formatBdt(item.basePrice)}
          </span>
        </div>
        <CardDescription className="line-clamp-2 leading-relaxed">
          {item.description || "Prepared fresh to order in our kitchen."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {item.variants.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Available Variants
            </p>
            <div className="flex flex-wrap gap-1.5">
              {item.variants.map((variant) => (
                <span
                  key={variant.id}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-xs text-foreground"
                >
                  <span>{variant.name}</span>
                  <span className="font-semibold text-primary">
                    {formatBdt(variant.price)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        <Button
          asChild={!unavailable}
          disabled={unavailable}
          variant={unavailable ? "secondary" : "outline"}
          size="sm"
          className="w-full"
        >
          {unavailable ? (
            <span>Currently Unavailable</span>
          ) : (
            <Link href="/kiosk">Order at Kiosk</Link>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
