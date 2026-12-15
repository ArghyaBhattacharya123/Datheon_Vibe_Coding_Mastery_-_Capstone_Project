import { AiBaristaTeaser } from "@/components/landing/AiBaristaTeaser";
import { AuthGatewayCard } from "@/components/landing/AuthGatewayCard";
import { CoffeeScrollClock } from "@/components/landing/CoffeeScrollClock";
import { CoffeeZigzagStream } from "@/components/landing/CoffeeZigzagStream";
import { Footer } from "@/components/landing/Footer";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { ProblemSection } from "@/components/landing/ProblemSection";

export default function HomePage() {
  return (
    <div className="relative flex flex-1 flex-col overflow-x-clip">
      <CoffeeZigzagStream />
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-8 sm:gap-16 sm:px-6 sm:py-12">
        <HeroSection />
        <ProblemSection />
        <HowItWorksSection />
        <AiBaristaTeaser />
        <AuthGatewayCard />
      </main>
      <CoffeeScrollClock />
      <Footer />
    </div>
  );
}
