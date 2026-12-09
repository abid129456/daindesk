"use client";

import Image from "next/image";
import { ClipboardCheck, Clock3, Utensils } from "lucide-react";

const FEATURES = [
  { title: "Menu-backed ordering", description: "The kiosk checks current menu availability and calculates item prices from stored menu data.", icon: Utensils },
  { title: "Reservation requests", description: "Guests can request a booking; staff review the request and assign a suitable table.", icon: ClipboardCheck },
  { title: "Order status updates", description: "Kitchen staff move orders through the receiving, preparing, and ready stages.", icon: Clock3 },
];

export function AboutSection() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        {/* <div className="overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-sm">
          <Image src="/images/kichen.jpg" alt="Illustration for the DineDesk ordering workflow" width={600} height={400} className="h-auto w-full rounded-xl object-cover" />
        </div> */}


        <div className="group relative animate-[heroFloat_6s_ease-in-out_infinite] overflow-hidden rounded-2xl border border-white/15 bg-card p-3 shadow-[0_15px_45px_rgba(0,0,0,0.18)] transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_25px_55px_rgba(249,115,22,0.22)]">
          
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-orange-500/20 via-amber-300/10 to-orange-500/20 opacity-40 blur-xl transition-opacity duration-500 group-hover:opacity-100"
          />

          
          <div className="relative overflow-hidden rounded-xl">
            <Image
              src="/images/kichen.jpg"
              alt="Illustration for the DineDesk ordering workflow"
              width={600}
              height={400}
              className="h-auto w-full rounded-xl object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />

            
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-20" />
          </div>

          
          <div className="pointer-events-none absolute inset-0 rounded-2xl border border-white/10 transition-colors duration-500 group-hover:border-orange-400/50" />
        </div>


        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">How it works</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">From Menu to Kitchen Queue</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              DineDesk connects the current menu, guest reservation requests, table kiosk, Admin order management, and Chef kitchen display.
            </p>
          </div>
          <div className="grid gap-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex items-start gap-3.5 rounded-xl border border-border bg-card p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><Icon className="h-4 w-4" /></span>
                  <div><h3 className="text-sm font-semibold text-foreground">{feature.title}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{feature.description}</p></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

