"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import type { CoffeeEntry } from "@/data/coffees";
import {
  ALLERGEN_OPTIONS,
  BARISTA_MOODS,
  recommendWithRules,
  type BaristaAllergen,
  type BaristaCaffeinePref,
  type BaristaPreferences,
  type BaristaTemperaturePref,
} from "@/lib/barista-rules";
import { addToCart } from "@/lib/cart";
import { insertBrewEntry } from "@/lib/journal";

interface ServerBaristaResponse {
  key: string;
  primary: CoffeeEntry;
  alternatives: CoffeeEntry[];
  explanation: string;
  source: "gemini" | "rules";
  safeCount: number;
  recommendationId: string | null;
  remainingQuota: number | null;
  statusNote: string | null;
}

const TEMPERATURE_OPTIONS: readonly {
  id: BaristaTemperaturePref;
  label: string;
}[] = [
  { id: "any", label: "Any" },
  { id: "hot", label: "Hot & Warm" },
  { id: "cold", label: "Cold & Iced" },
];

const CAFFEINE_OPTIONS: readonly {
  id: BaristaCaffeinePref;
  label: string;
}[] = [
  { id: "any", label: "Any" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

export function AiBaristaCard() {
  const [mood, setMood] = useState<string>(BARISTA_MOODS[0].id);
  const [temperature, setTemperature] = useState<BaristaTemperaturePref>("any");
  const [caffeine, setCaffeine] = useState<BaristaCaffeinePref>("any");
  const [excludeAllergens, setExcludeAllergens] = useState<BaristaAllergen[]>(
    [],
  );
  const [includeAlcohol, setIncludeAlcohol] = useState(false);
  const [confirmedLegalAge, setConfirmedLegalAge] = useState(false);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [serverResult, setServerResult] =
    useState<ServerBaristaResponse | null>(null);

  const [addedToCartSlug, setAddedToCartSlug] = useState<string | null>(null);
  const [journalState, setJournalState] = useState<
    "idle" | "saving" | "saved" | "auth" | "error"
  >("idle");

  const cartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const journalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (cartTimerRef.current) clearTimeout(cartTimerRef.current);
      if (journalTimerRef.current) clearTimeout(journalTimerRef.current);
    };
  }, []);

  const preferences: BaristaPreferences = useMemo(
    () => ({
      mood,
      temperature,
      caffeine,
      excludeAllergens,
      includeAlcohol,
      confirmedLegalAge: includeAlcohol ? confirmedLegalAge : false,
      notes,
    }),
    [
      mood,
      temperature,
      caffeine,
      excludeAllergens,
      includeAlcohol,
      confirmedLegalAge,
      notes,
    ],
  );

  const preferenceKey = useMemo(
    () => JSON.stringify(preferences),
    [preferences],
  );

  // Instant safety-first deterministic preview so allergen/alcohol exclusions apply immediately
  const liveRulesResult = useMemo(
    () => recommendWithRules(preferences),
    [preferences],
  );

  const activeMatch =
    serverResult && serverResult.key === preferenceKey
      ? serverResult
      : {
          primary: liveRulesResult.primary,
          alternatives: liveRulesResult.alternatives,
          explanation: liveRulesResult.explanation,
          source: "rules" as const,
          safeCount: liveRulesResult.safeCandidatePool.length,
          recommendationId: null,
          remainingQuota: null,
          statusNote: null,
        };

  const primaryCoffee = activeMatch.primary;

  function toggleAllergen(allergen: BaristaAllergen) {
    setExcludeAllergens((prev) =>
      prev.includes(allergen)
        ? prev.filter((item) => item !== allergen)
        : [...prev, allergen],
    );
    setJournalState("idle");
  }

  function handleAlcoholToggle(checked: boolean) {
    setIncludeAlcohol(checked);
    if (!checked) {
      setConfirmedLegalAge(false);
    }
    setJournalState("idle");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setApiError(null);
    setJournalState("idle");

    try {
      const response = await fetch("/api/barista", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });

      const payload = (await response.json()) as {
        primary?: CoffeeEntry;
        alternatives?: CoffeeEntry[];
        explanation?: string;
        source?: "gemini" | "rules";
        safeCount?: number;
        recommendationId?: string | null;
        remainingQuota?: number | null;
        statusNote?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.primary) {
        setApiError(
          payload.error ??
            "Could not fetch a barista match right now. Showing local rules match.",
        );
        setSubmitting(false);
        return;
      }

      setServerResult({
        key: preferenceKey,
        primary: payload.primary,
        alternatives: payload.alternatives ?? [],
        explanation: payload.explanation ?? liveRulesResult.explanation,
        source: payload.source === "gemini" ? "gemini" : "rules",
        safeCount:
          payload.safeCount ?? liveRulesResult.safeCandidatePool.length,
        recommendationId: payload.recommendationId ?? null,
        remainingQuota:
          typeof payload.remainingQuota === "number"
            ? payload.remainingQuota
            : null,
        statusNote: payload.statusNote ?? null,
      });
    } catch {
      setApiError(
        "Network hiccup contacting /api/barista. Showing verified rules match.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddToCart() {
    addToCart({
      slug: primaryCoffee.slug,
      name: primaryCoffee.name,
      category: primaryCoffee.category,
      temperature: primaryCoffee.temperature,
      milkLabel: primaryCoffee.milk,
    });
    if (cartTimerRef.current) clearTimeout(cartTimerRef.current);
    setAddedToCartSlug(primaryCoffee.slug);
    cartTimerRef.current = setTimeout(() => setAddedToCartSlug(null), 1600);
  }

  async function handleSaveToJournal() {
    if (journalState === "saving") return;
    if (journalTimerRef.current) clearTimeout(journalTimerRef.current);

    setJournalState("saving");
    const result = await insertBrewEntry({
      drink_slug: primaryCoffee.slug,
      drink_name: primaryCoffee.name,
      rating: 5,
      notes: activeMatch.explanation,
      recommendation_id: activeMatch.recommendationId,
    });

    if (result.unauthenticated) {
      setJournalState("auth");
      journalTimerRef.current = setTimeout(() => setJournalState("idle"), 3500);
      return;
    }

    if (result.error) {
      setJournalState("error");
      journalTimerRef.current = setTimeout(() => setJournalState("idle"), 2500);
      return;
    }

    setJournalState("saved");
    journalTimerRef.current = setTimeout(() => setJournalState("idle"), 2500);
  }

  const isWarningDietary =
    primaryCoffee.dietaryNotes.includes("Allergens") ||
    primaryCoffee.dietaryNotes.includes("18+");

  return (
    <section
      id="ai-barista"
      aria-labelledby="ai-barista-heading"
      className="reveal-up scroll-mt-28 border-t border-border pt-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-accent-text" aria-hidden="true" />
            <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
              AI Barista Engine
            </p>
            <Chip variant="accent">Gemini + Rules Safety Gate</Chip>
          </div>
          <h2
            id="ai-barista-heading"
            className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
          >
            Match a cup to your mood &amp; dietary needs
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted sm:text-base">
            Set your mood, temperature, and strict allergen or alcohol gates
            below. Allergen and 18+ safety filters always run first and are
            never relaxed.
          </p>
        </div>

        <div className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-fg-muted">
          <ShieldCheck
            className="h-4 w-4 text-accent-text"
            aria-hidden="true"
          />
          <span>
            <strong className="text-fg">{activeMatch.safeCount}</strong> safe
            drinks eligible
          </span>
        </div>
      </div>

      <GlassCard padding="lg" className="mt-7">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left column: interactive preferences form */}
          <form
            onSubmit={handleSubmit}
            className="min-w-0 space-y-5 lg:col-span-6"
          >
            {/* Mood pills */}
            <fieldset>
              <legend className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                1. Pick Your Mood
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {BARISTA_MOODS.map((option) => (
                  <Chip
                    key={option.id}
                    variant="outline"
                    selected={mood === option.id}
                    onClick={() => {
                      setMood(option.id);
                      setJournalState("idle");
                    }}
                  >
                    {option.label}
                  </Chip>
                ))}
              </div>
            </fieldset>

            {/* Temperature & Caffeine */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <fieldset>
                <legend className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                  2. Temperature
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TEMPERATURE_OPTIONS.map((opt) => (
                    <Chip
                      key={opt.id}
                      variant="outline"
                      selected={temperature === opt.id}
                      onClick={() => {
                        setTemperature(opt.id);
                        setJournalState("idle");
                      }}
                    >
                      {opt.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                  3. Caffeine
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {CAFFEINE_OPTIONS.map((opt) => (
                    <Chip
                      key={opt.id}
                      variant="outline"
                      selected={caffeine === opt.id}
                      onClick={() => {
                        setCaffeine(opt.id);
                        setJournalState("idle");
                      }}
                    >
                      {opt.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            </div>

            {/* Allergen Exclusions */}
            <fieldset>
              <legend className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                4. Allergen Exclusions
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALLERGEN_OPTIONS.map((option) => {
                  const active = excludeAllergens.includes(option.id);
                  return (
                    <Chip
                      key={option.id}
                      variant="outline"
                      selected={active}
                      onClick={() => toggleAllergen(option.id)}
                    >
                      {active ? `✓ ${option.label}` : option.label}
                    </Chip>
                  );
                })}
              </div>
            </fieldset>

            {/* Explicit Alcohol Gate */}
            <div className="space-y-2.5 rounded-2xl border border-border bg-bg-elevated p-4">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-fg">
                <input
                  type="checkbox"
                  checked={includeAlcohol}
                  onChange={(e) => handleAlcoholToggle(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Include Alcoholic Coffees (optional)</span>
              </label>

              {includeAlcohol && (
                <label className="flex cursor-pointer items-center gap-3 pl-7 text-xs font-medium text-accent-text">
                  <input
                    type="checkbox"
                    checked={confirmedLegalAge}
                    onChange={(e) => {
                      setConfirmedLegalAge(e.target.checked);
                      setJournalState("idle");
                    }}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>
                    I confirm I am 18+ / legal drinking age to view spirited
                    drinks
                  </span>
                </label>
              )}
            </div>

            {/* Taste Note */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="barista-notes-input"
                  className="text-xs font-semibold uppercase tracking-wider text-fg-muted"
                >
                  5. Taste Note{" "}
                  <span className="font-normal">(optional)</span>
                </label>
                <span className="text-xs tabular-nums text-fg-muted">
                  {notes.length}/300
                </span>
              </div>
              <input
                id="barista-notes-input"
                type="text"
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., chocolatey, cinnamon spice, bright citrus, oat friendly..."
                className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-bg px-3.5 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              />
            </div>

            {apiError && (
              <p
                role="alert"
                className="rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2 text-xs font-medium text-danger"
              >
                {apiError}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting ? "Finding Barista Match..." : "Find My Match"}
              </span>
            </Button>
          </form>

          {/* Right column: matched drink result */}
          <div
            role="status"
            aria-live="polite"
            data-drink-slug={primaryCoffee.slug}
            data-drink-category={primaryCoffee.category}
            data-safe-count={activeMatch.safeCount}
            data-match-source={activeMatch.source}
            className="editorial-card min-w-0 rounded-2xl p-5 sm:p-6 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Chip
                  variant={
                    activeMatch.source === "gemini" ? "accent" : "outline"
                  }
                >
                  {activeMatch.source === "gemini"
                    ? "Gemini Barista"
                    : "Rules Barista"}
                </Chip>
                {activeMatch.remainingQuota !== null && (
                  <span className="text-[11px] font-medium text-fg-muted">
                    {activeMatch.remainingQuota}/20 daily AI picks left
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Chip variant="outline">
                  {primaryCoffee.temperature === "hot" ? "Hot & Warm" : "Cold & Iced"}
                </Chip>
                <Chip variant="outline">
                  {primaryCoffee.caffeine} caffeine
                </Chip>
              </div>
            </div>

            {activeMatch.statusNote && (
              <p className="mt-2 text-xs text-fg-muted">
                {activeMatch.statusNote}
              </p>
            )}

            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <CoffeeVisual
                slug={primaryCoffee.slug}
                category={primaryCoffee.category}
                name={primaryCoffee.name}
                size="md"
                className="mx-0 shrink-0"
              />

              <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                <p className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
                  {primaryCoffee.subCategory}
                </p>
                <h3 className="font-serif text-2xl font-semibold text-fg sm:text-3xl">
                  {primaryCoffee.name}
                </h3>
                <p className="text-sm leading-relaxed text-fg-muted">
                  {activeMatch.explanation}
                </p>
              </div>
            </div>

            {/* Flavor & Dietary Badges */}
            <div className="mt-4 flex flex-wrap gap-2">
              {primaryCoffee.flavorNotes.slice(0, 3).map((note) => (
                <Chip key={note} variant="outline">
                  {note}
                </Chip>
              ))}
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                  isWarningDietary
                    ? "border-accent-border bg-accent-soft text-accent-text"
                    : "border-border bg-bg-elevated text-fg"
                }`}
              >
                {primaryCoffee.dietaryNotes}
              </span>
            </div>

            {/* Primary Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
              <Link
                href={`/order?drink=${encodeURIComponent(primaryCoffee.slug)}`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <span>Order This Match</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={handleAddToCart}
              >
                {addedToCartSlug === primaryCoffee.slug ? (
                  <>
                    <Check
                      className="h-4 w-4 text-accent-text"
                      aria-hidden="true"
                    />
                    <span className="text-accent-text">Added ✓</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>Add to Cart</span>
                  </>
                )}
              </Button>

              {journalState === "auth" ? (
                <Link
                  href="/#auth-gateway"
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-accent-border bg-accent-soft px-3.5 py-1.5 text-xs font-medium text-accent-text hover:bg-accent hover:text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Sign in to save →</span>
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={journalState === "saving"}
                  onClick={() => void handleSaveToJournal()}
                  className="border border-border bg-bg"
                >
                  {journalState === "saved" ? (
                    <>
                      <Check
                        className="h-4 w-4 text-accent-text"
                        aria-hidden="true"
                      />
                      <span className="text-accent-text">Saved ✓</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus
                        className="h-4 w-4 text-accent-text"
                        aria-hidden="true"
                      />
                      <span>
                        {journalState === "saving"
                          ? "Saving..."
                          : journalState === "error"
                            ? "Retry save"
                            : "Save to Journal"}
                      </span>
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* 2 Safe Runner-Up Pills */}
            {activeMatch.alternatives.length > 0 && (
              <div className="mt-5 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                  Safe Runner-Up Matches
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeMatch.alternatives.slice(0, 2).map((alt) => (
                    <Link
                      key={alt.slug}
                      href={`/order?drink=${encodeURIComponent(alt.slug)}`}
                      data-runner-up-slug={alt.slug}
                      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-bg-elevated px-3.5 py-1.5 text-xs font-medium text-fg transition-colors hover:border-accent-border hover:bg-accent-soft hover:text-accent-text motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{alt.name}</span>
                      <span className="text-fg-muted">
                        · {alt.flavorNotes[0]}
                      </span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </section>
  );
}
