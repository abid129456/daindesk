import { ChefHat, Clock3, CreditCard, MonitorSmartphone } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

const FEATURES = [
  { title: "No Customer Login", description: "Browse the menu, request a table reservation, or order at the kiosk as a guest.", icon: MonitorSmartphone },
  { title: "Kitchen Queue", description: "Kiosk orders appear in the kitchen queue for staff to prepare and mark ready.", icon: ChefHat },
  { title: "Order Tracking", description: "Follow status updates on a tracking page that refreshes automatically.", icon: Clock3 },
  { title: "Cash at Counter", description: "Cash orders remain pending until an Admin records collection at the counter.", icon: CreditCard },
];

export function WhyChooseUsSection() {
  return (
    <section className="border-y border-border bg-secondary/20  max-w-6xl mx-auto">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Guest and Staff Workflows</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Ordering Without a Customer Account</h2>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <ScrollReveal key={feature.title} delay={index * 65}>
                <Card>
                  <CardHeader>
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary"><Icon className="h-5 w-5" /></span>
                    <CardTitle className="pt-2 text-base">{feature.title}</CardTitle>
                    <CardDescription className="leading-relaxed">{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
