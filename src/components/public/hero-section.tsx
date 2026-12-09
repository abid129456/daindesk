import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section
      className="relative isolate border-b border-border bg-background bg-cover bg-center max-w-6xl mx-auto "
      style={{ backgroundImage: "url('/images/abid.jpg')" }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/75 to-black/55"
      />
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 md:py-20">
        <div className="space-y-6">
          <div className="hero-enter inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3.5 py-1 text-xs font-medium text-secondary-foreground">
            Table reservations - Kiosk ordering
          </div>
          <h1 className="hero-enter hero-enter-delay-1 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Restaurant Ordering,{" "}
            <span className="text-orange-200">Made Simple</span>
          </h1>
          <p className="hero-enter hero-enter-delay-2 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Browse the current menu, request a table reservation, or place an
            order from an available table kiosk. Menu prices and availability
            come from the restaurant&apos;s active menu.
          </p>
          <div className="hero-enter hero-enter-delay-3 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/kiosk">Order Now<ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/menu"><Utensils className="h-4 w-4" />Explore Menu</Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="text-white   hover:text-white hover:bg-slate-700  ">
              <Link href="/reservation"><CalendarDays className="h-4 w-4" />Reservations</Link>
            </Button>
          </div>
          <dl className="grid grid-cols-3 gap-4 border-t border-white/25 pt-6 text-sm">
            <div><dt className="text-white/70">Ordering</dt><dd className="font-semibold text-white">Guest Kiosk</dd></div>
            <div><dt className="text-white/70">Kitchen</dt><dd className="font-semibold text-white">Kitchen Queue</dd></div>
            <div><dt className="text-white/70">Currency</dt><dd className="font-semibold text-white">BDT</dd></div>
          </dl>
        </div>
        


        <div className="hero-art group relative animate-[heroFloat_5s_ease-in-out_infinite] overflow-hidden rounded-2xl border border-white/20 bg-card/80 p-1 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur-sm transition-all duration-500 hover:scale-[1.03] hover:shadow-[0_25px_70px_rgba(249,115,22,0.25)]">
          
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-orange-500/20 via-amber-300/10 to-orange-500/20 opacity-50 blur-xl transition-opacity duration-500 group-hover:opacity-100"
          />

          
          <div className="relative overflow-hidden rounded-xl">
            <Image
              src="/images/abid2.jpg"
              alt="Restaurant dining experience"
              width={800}
              height={600}
              priority
              className="h-auto w-full rounded-xl object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />

           
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10 opacity-70 transition-opacity duration-500 group-hover:opacity-30" />
          </div>


          <div className="pointer-events-none absolute inset-0 rounded-2xl border border-white/10 transition-colors duration-500 group-hover:border-orange-300/50" />
        </div>


      </div>
    </section>
  );
}
