import { Star } from "lucide-react";
import type { DemoTestimonial } from "@/data/demo-menu";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface TestimonialsSectionProps {
  testimonials: DemoTestimonial[];
}

export function TestimonialsSection({
  testimonials,
}: TestimonialsSectionProps) {
  return (
    <section className="border-y border-border bg-secondary/25">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Guest Feedback (Demo Content)
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              What Guests Say
            </h2>
          </div>
          <span className="w-fit rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Sample Demo Testimonials
          </span>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <Card key={t.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div
                  className="flex items-center gap-1 text-accent"
                  aria-label={`${t.rating} out of 5 stars`}
                >
                  {Array.from({ length: t.rating }).map((_, index) => (
                    <Star
                      key={index}
                      className="h-4 w-4 fill-current"
                    />
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-foreground">
                  “{t.quote}”
                </p>
                <div className="border-t border-border pt-3">
                  <p className="text-sm font-semibold text-foreground">
                    {t.author}
                  </p>
                  <p className="text-xs text-muted-foreground">{t.roleLabel}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
