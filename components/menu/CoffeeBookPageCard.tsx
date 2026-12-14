"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, RotateCw } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { COFFEE_CHAPTERS, type CoffeeEntry } from "@/data/coffees";

interface CoffeeBookPageCardProps {
  coffee: CoffeeEntry;
  pageNumber: number;
  isFlipped: boolean;
  onToggleFlip: (slug: string) => void;
}

const CAFFEINE_LABELS: Record<CoffeeEntry["caffeine"], string> = {
  none: "Caffeine-free",
  low: "Low caffeine",
  medium: "Medium caffeine",
  high: "High caffeine",
};

const BODY_LABELS: Record<CoffeeEntry["body"], string> = {
  light: "Light body",
  medium: "Medium body",
  full: "Full body",
};

export function CoffeeBookPageCard({
  coffee,
  pageNumber,
  isFlipped,
  onToggleFlip,
}: CoffeeBookPageCardProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const frontButtonRef = useRef<HTMLButtonElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);

  const chapterMeta = COFFEE_CHAPTERS.find((c) => c.id === coffee.category);
  const formattedPage = String(pageNumber).padStart(2, "0");
  const orderHref = `/order?drink=${encodeURIComponent(coffee.slug)}`;

  function handleFlip(target: "details" | "overview") {
    onToggleFlip(coffee.slug);
    requestAnimationFrame(() => {
      if (target === "details") {
        backButtonRef.current?.focus();
      } else {
        frontButtonRef.current?.focus();
      }
    });
  }

  const frontContent = (
    <div className="flex h-full flex-col justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
            Page {formattedPage}
          </span>
          <Chip variant={coffee.category === "alcoholic" ? "accent" : "outline"}>
            {chapterMeta?.badge ?? chapterMeta?.label}
          </Chip>
        </div>

        <div className="mt-3 flex items-center gap-3.5 sm:gap-4">
          <CoffeeVisual
            slug={coffee.slug}
            category={coffee.category}
            name={coffee.name}
            size="sm"
            className="mx-0"
          />

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
              {coffee.subCategory}
            </p>
            <h3 className="mt-1 font-serif text-xl font-semibold tracking-tight text-fg sm:text-[1.6rem]">
              {coffee.name}
            </h3>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
          {coffee.description}
        </p>
      </div>

      <div className="border-t border-border pt-4">
        <p className="text-xs font-medium text-fg-muted">
          {coffee.flavorNotes.slice(0, 2).join(" · ")} ·{" "}
          {coffee.temperature === "hot" ? "Served Hot" : "Served Cold"} ·{" "}
          {BODY_LABELS[coffee.body]}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            ref={frontButtonRef}
            type="button"
            onClick={() => handleFlip("details")}
            aria-expanded={isFlipped}
            aria-label={`View tasting details for ${coffee.name}`}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3.5 py-1.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent hover:text-accent-ink motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <span>Details</span>
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <Link
            href={orderHref}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-accent-border bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <span>Order This Drink</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );

  const backContent = (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
          <div className="min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-widest text-accent-text">
              {coffee.subCategory}
            </span>
            <h3 className="font-serif text-xl font-semibold text-fg">
              {coffee.name}
            </h3>
          </div>

          <button
            ref={backButtonRef}
            type="button"
            onClick={() => handleFlip("overview")}
            aria-expanded={isFlipped}
            aria-label={`Return to overview for ${coffee.name}`}
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg px-3.5 py-1 text-xs font-medium text-fg transition-colors hover:border-accent-border hover:bg-accent-soft motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <span>Overview</span>
            <RotateCw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Flavor notes">
          {coffee.flavorNotes.map((note) => (
            <Chip key={note} variant="accent" className="px-2.5 py-0.5 text-xs">
              {note}
            </Chip>
          ))}
        </div>

        <dl className="mt-3 grid grid-cols-1 gap-1.5 text-xs sm:text-[13px]">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-fg-muted">
                Temp &amp; Body
              </dt>
              <dd className="text-fg">
                {coffee.temperature === "hot" ? "Hot" : "Cold"} ·{" "}
                {BODY_LABELS[coffee.body]}
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-fg-muted">
                Milk
              </dt>
              <dd className="text-fg">{coffee.milk}</dd>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-semibold uppercase tracking-wider text-fg-muted">
              Roast
            </dt>
            <dd className="text-fg">{coffee.roast}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-semibold uppercase tracking-wider text-fg-muted">
              Ratio
            </dt>
            <dd className="text-fg">{coffee.ratio}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="font-semibold uppercase tracking-wider text-fg-muted">
              Origin
            </dt>
            <dd className="text-fg">{coffee.origin}</dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-fg">
            {CAFFEINE_LABELS[coffee.caffeine]}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-fg-muted">Bitterness:</span>
            <span
              className="inline-flex items-center gap-1"
              aria-label={`Bitterness ${coffee.bitterness} out of 5`}
            >
              {[1, 2, 3, 4, 5].map((level) => (
                <span
                  key={level}
                  aria-hidden="true"
                  className={
                    level <= coffee.bitterness
                      ? "h-2 w-2 rounded-full bg-accent"
                      : "h-2 w-2 rounded-full border border-border"
                  }
                />
              ))}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-fg-muted">
            Allergens:{" "}
            <strong
              className={
                coffee.allergens.length > 0
                  ? "font-semibold text-accent-text"
                  : "font-medium text-fg"
              }
            >
              {coffee.allergens.length > 0 ? coffee.allergens.join(", ") : "None"}
            </strong>
          </span>

          <Link
            href={orderHref}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-accent-border bg-accent px-3.5 py-1 text-xs font-medium text-accent-ink shadow-sm transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <span>Order This Drink</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );

  if (prefersReducedMotion) {
    return (
      <article className="relative h-[495px] w-full sm:h-[470px]">
        <motion.div
          key={isFlipped ? "back" : "front"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16 }}
          className={`h-full w-full overflow-y-auto rounded-2xl p-5 sm:p-6 ${
            isFlipped ? "book-page-back" : "book-page-front"
          }`}
        >
          {isFlipped ? backContent : frontContent}
        </motion.div>
      </article>
    );
  }

  return (
    <article className="book-perspective relative h-[505px] w-full sm:h-[475px]">
      <motion.div
        className="book-3d relative h-full w-full"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          aria-hidden={isFlipped}
          inert={isFlipped}
          className="book-page-front backface-hidden absolute inset-0 overflow-y-auto rounded-2xl p-5 sm:p-6"
        >
          {frontContent}
        </div>

        <div
          aria-hidden={!isFlipped}
          inert={!isFlipped}
          style={{ transform: "rotateY(180deg)" }}
          className="book-page-back backface-hidden absolute inset-0 overflow-y-auto rounded-2xl p-5 sm:p-6"
        >
          {backContent}
        </div>
      </motion.div>
    </article>
  );
}
