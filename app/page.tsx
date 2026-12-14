import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";
import { BRAND_NAME } from "@/lib/site";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-10 sm:px-6 sm:py-16">
      <section aria-labelledby="hero-heading" className="max-w-2xl">
        <Chip variant="accent">Digital Coffeehouse</Chip>
        <h1
          id="hero-heading"
          className="mt-4 text-4xl font-semibold tracking-tight text-fg sm:text-5xl"
        >
          Find a coffee that matches how you feel today.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-fg-muted sm:text-lg">
          {BRAND_NAME} helps people who only know a few café staples explore
          espresso, filter, and milk drinks guided by mood and flavor.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <GlassCard
          as="section"
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="scroll-mt-24"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
            01
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 text-2xl font-semibold text-fg"
          >
            How It Works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
            Start from your current mood, preferred texture, and sweetness
            comfort to uncover drinks beyond your usual order.
          </p>
        </GlassCard>

        <GlassCard
          as="section"
          id="coffee-book"
          aria-labelledby="coffee-book-heading"
          className="scroll-mt-24"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
            02
          </p>
          <h2
            id="coffee-book-heading"
            className="mt-2 text-2xl font-semibold text-fg"
          >
            Coffee Book
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
            Browse clear roast, milk-ratio, and flavor notes in plain language
            without barista jargon.
          </p>
        </GlassCard>

        <GlassCard
          as="section"
          id="tasting-club"
          aria-labelledby="tasting-club-heading"
          className="scroll-mt-24"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
            03
          </p>
          <h2
            id="tasting-club-heading"
            className="mt-2 text-2xl font-semibold text-fg"
          >
            Tasting Club
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
            Join early access for seasonal brew notes and the upcoming AI
            Barista pairing guide.
          </p>
        </GlassCard>
      </div>
    </main>
  );
}
