import Link from "next/link";
import { ArrowDown, BookOpen } from "lucide-react";
import { BRAND_NAME } from "@/lib/site";
import { buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="grid grid-cols-1 items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-10"
    >
      <div className="reveal-up min-w-0 lg:col-span-7">
        <Chip variant="accent">Mood &amp; Taste Coffee Guide</Chip>

        <h1
          id="hero-heading"
          className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-fg sm:text-5xl lg:text-[3.35rem]"
        >
          Find your next coffee by mood and taste, not guesswork.
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg">
          If you usually stick to the same latte or cappuccino, {BRAND_NAME}{" "}
          turns how you want to feel into a drink you will actually enjoy.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a
            href="#auth-gateway"
            className={buttonClasses({
              variant: "primary",
              size: "lg",
              className: "group w-full sm:w-auto",
            })}
          >
            <span>Enter Tasting Room</span>
            <ArrowDown
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </a>

          <Link
            href="/explore"
            className={buttonClasses({
              variant: "glass",
              size: "lg",
              className: "group w-full sm:w-auto",
            })}
          >
            <BookOpen
              className="h-4 w-4 transition-transform duration-200 group-hover:-rotate-6 motion-reduce:transition-none"
              aria-hidden="true"
            />
            <span>Flip through the Coffee Book</span>
          </Link>
        </div>
      </div>

      <div className="reveal-up reveal-delay-1 min-w-0 lg:col-span-5">
        <GlassCard padding="lg" className="relative overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
              Morning Ritual
            </span>
            <Chip variant="outline">Warm · Silky</Chip>
          </div>

          <div className="my-3">
            <CoffeeVisual
              slug="default-hot"
              category="hot"
              name="Warm morning coffee"
              size="lg"
              priority
            />
          </div>

          <div className="border-t border-border pt-4">
            <p className="font-serif text-lg font-semibold text-fg">
              Every cup starts with a feeling
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">
              Creamy and comforting, bright and crisp, or deep and slow, matched
              in plain language.
            </p>
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
