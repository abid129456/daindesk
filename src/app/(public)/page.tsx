import { AlertCircle } from "lucide-react";
import { AboutSection } from "@/components/public/about-section";
import { CategorySection } from "@/components/public/category-section";
import { ContactSection } from "@/components/public/contact-section";
import { FeaturedMenu } from "@/components/public/featured-menu";
import { FinalCtaSection } from "@/components/public/final-cta-section";
import { HeroSection } from "@/components/public/hero-section";
import { WhyChooseUsSection } from "@/components/public/why-choose-us-section";
import { getPublicFeaturedMenu } from "@/server/services/menu/public-menu.service";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { categories, featuredItems, dbError } = await getPublicFeaturedMenu(4);

  return (
    <>
      <HeroSection />
      {dbError && (
        <div role="alert" className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-4 text-sm text-destructive sm:px-6">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>The live menu is temporarily unavailable. Please try again shortly.</p>
        </div>
      )}
      <CategorySection categories={categories} />
      <FeaturedMenu items={featuredItems} />
      <ScrollReveal><AboutSection /></ScrollReveal>
      <ScrollReveal><WhyChooseUsSection /></ScrollReveal>
      <ScrollReveal><ContactSection /></ScrollReveal>
      <ScrollReveal><FinalCtaSection /></ScrollReveal>
    </>
  );
}
