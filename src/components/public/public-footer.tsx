import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40 text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><UtensilsCrossed className="h-5 w-5" /></span>
              <span className="text-lg font-bold">DineDesk</span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">Browse the current menu, request a table reservation, or order from an available table kiosk.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><Link href="/" className="hover:text-primary hover:underline">Home</Link></li>
              <li><Link href="/menu" className="hover:text-primary hover:underline">Menu</Link></li>
              <li><Link href="/kiosk" className="hover:text-primary hover:underline">Kiosk</Link></li>
              <li><Link href="/reservation" className="hover:text-primary hover:underline">Reservations</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">Order Help</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Cash-at-counter is the available payment method. Order status can be checked using the private tracking link shown after checkout.</p>
            <Link href="/pickup-display" className="mt-3 inline-block text-sm text-primary hover:underline">Pickup display</Link>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">Staff</h3>
            <p className="mt-3 text-sm text-muted-foreground">Staff members can sign in to their workspace.</p>
            <Link href="/login" className="mt-3 inline-block text-sm text-primary hover:underline">Staff login</Link>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} DineDesk. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
