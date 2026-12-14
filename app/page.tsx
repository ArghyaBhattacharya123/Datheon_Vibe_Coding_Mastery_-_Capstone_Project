import { AiBaristaTeaser } from "@/components/landing/AiBaristaTeaser";
import { Footer } from "@/components/landing/Footer";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { UpcomingPlaceholders } from "@/components/landing/UpcomingPlaceholders";
import { CoffeeBook } from "@/components/menu/CoffeeBook";

export default function HomePage() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-8 sm:gap-16 sm:px-6 sm:py-12">
        <HeroSection />
        <ProblemSection />
        <HowItWorksSection />
        <AiBaristaTeaser />
        <CoffeeBook />
        <UpcomingPlaceholders />
      </main>
      <Footer />
    </>
  );
}
