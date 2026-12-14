import { BookOpen, Mail } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";

export function UpcomingPlaceholders() {
  return (
    <div className="flex flex-col gap-8 border-t border-border pt-12">
      <section
        id="coffee-book"
        aria-labelledby="coffee-book-heading"
        className="reveal-up scroll-mt-28 editorial-card rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <BookOpen
                className="h-4 w-4 text-accent-text"
                aria-hidden="true"
              />
              <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
                Coffee Book
              </span>
              <Chip variant="outline">Coming next</Chip>
            </div>
            <h2
              id="coffee-book-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-fg sm:text-3xl"
            >
              Flip through classic drinks without barista jargon
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-fg-muted sm:text-base">
              Interactive pages comparing espresso, filter, and milk drinks by
              strength, milk ratio, and flavor profile will live here next.
            </p>
          </div>
        </div>
      </section>

      <GlassCard
        as="section"
        id="tasting-club"
        aria-labelledby="tasting-club-heading"
        padding="lg"
        className="reveal-up scroll-mt-28"
      >
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <Mail className="h-4 w-4 text-accent-text" aria-hidden="true" />
            <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
              Tasting Club
            </span>
            <Chip variant="accent">Early Access</Chip>
          </div>
          <h2
            id="tasting-club-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-fg sm:text-3xl"
          >
            Join the Tasting Club
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-fg-muted sm:text-base">
            The waitlist signup form will appear right here next so you can
            receive early access to the AI Barista and seasonal brew notes.
          </p>
        </div>
      </GlassCard>
    </div>
  );
}
