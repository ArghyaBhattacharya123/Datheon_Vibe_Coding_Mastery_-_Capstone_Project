"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { CoffeeVisual } from "@/components/ui/CoffeeVisual";
import { GlassCard } from "@/components/ui/GlassCard";
import { COFFEE_CHAPTERS, COFFEES, type CoffeeEntry } from "@/data/coffees";
import {
  ALLERGEN_OPTIONS,
  filterSafeCoffeePool,
  type BaristaAllergen,
} from "@/lib/barista-rules";
import type { ProposedCartAction } from "@/lib/barista/intent";
import type { BaristaLayerName } from "@/lib/barista/pipeline";
import { addToCart } from "@/lib/cart";
import { cn } from "@/lib/cn";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  followUp?: string | null;
  layer?: BaristaLayerName;
  source?: "gemini" | "rules";
  recommendedSlugs?: string[];
  proposedCartActions?: ProposedCartAction[];
  cartConfirmed?: boolean;
  statusNote?: string | null;
}

const QUICK_REPLIES: readonly string[] = [
  "Light & cold afternoon pick",
  "Cozy, creamy & not too bitter",
  "Add 2 espreso and 3 ice coffe to my bag",
  "I already had a heavy latte—something crisp",
];

const INITIAL_GREETING: ChatMessage = {
  id: "barista-welcome",
  role: "assistant",
  content:
    "Hi, I'm Emily, your Brewpath Barista! What would you like to have today? Tell me the flavors or mood you're craving, or ask me to prep drinks for your bag.",
};

export function AiBaristaCard() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Compact safety filter pills
  const [excludeAllergens, setExcludeAllergens] = useState<BaristaAllergen[]>(
    [],
  );
  const [includeAlcohol, setIncludeAlcohol] = useState(false);
  const [confirmedLegalAge, setConfirmedLegalAge] = useState(false);

  // Live header status metadata
  const [activeSource, setActiveSource] = useState<"gemini" | "rules">(
    "rules",
  );
  const [remainingQuota, setRemainingQuota] = useState<number | null>(null);
  const [addedSlugFeedback, setAddedSlugFeedback] = useState<string | null>(
    null,
  );
  const [chatError, setChatError] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const coffeeMap = useMemo(() => {
    const map = new Map<string, CoffeeEntry>();
    for (const item of COFFEES) {
      map.set(item.slug, item);
    }
    return map;
  }, []);

  const safePoolCount = useMemo(
    () =>
      filterSafeCoffeePool({
        excludeAllergens,
        includeAlcohol,
        confirmedLegalAge: includeAlcohol ? confirmedLegalAge : false,
      }).length,
    [excludeAllergens, includeAlcohol, confirmedLegalAge],
  );

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [messages.length, sending, prefersReducedMotion]);

  function toggleAllergen(allergen: BaristaAllergen) {
    setExcludeAllergens((prev) =>
      prev.includes(allergen)
        ? prev.filter((item) => item !== allergen)
        : [...prev, allergen],
    );
  }

  function handleAlcoholToggle() {
    setIncludeAlcohol((prev) => {
      const next = !prev;
      if (!next) {
        setConfirmedLegalAge(false);
      }
      return next;
    });
  }

  function handleQuickAddToCart(coffee: CoffeeEntry, quantity = 1) {
    addToCart({
      slug: coffee.slug,
      name: coffee.name,
      category: coffee.category,
      temperature: coffee.temperature,
      milkLabel: coffee.milk,
      quantity,
    });

    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setAddedSlugFeedback(coffee.slug);
    feedbackTimerRef.current = setTimeout(() => setAddedSlugFeedback(null), 1600);
  }

  function handleConfirmProposedCart(messageId: string) {
    const target = messages.find((m) => m.id === messageId);
    if (!target || target.cartConfirmed || !target.proposedCartActions?.length) {
      return;
    }

    for (const action of target.proposedCartActions) {
      const drink = coffeeMap.get(action.slug);
      if (!drink) continue;
      addToCart({
        slug: drink.slug,
        name: drink.name,
        category: drink.category,
        temperature: drink.temperature,
        milkLabel: drink.milk,
        quantity: action.quantity,
      });
    }

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, cartConfirmed: true } : m)),
    );
  }

  async function sendChatMessage(rawText: string) {
    const trimmed = rawText.trim().slice(0, 300);
    if (!trimmed || sending) return;

    // Strict Layer 0 history: up to 4 previous USER plain strings only (never assistant/system)
    const previousUserHistory = messages
      .filter((m) => m.role === "user")
      .slice(-4)
      .map((m) => m.content.slice(0, 300));

    const userMsg: ChatMessage = {
      id: `user-${++msgCounterRef.current}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatError(null);
    setSending(true);

    try {
      const response = await fetch("/api/barista", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: previousUserHistory,
          excludeAllergens,
          includeAlcohol,
          confirmedLegalAge: includeAlcohol ? confirmedLegalAge : false,
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        followUp?: string | null;
        layer?: BaristaLayerName;
        recommendedSlugs?: string[];
        proposedCartActions?: ProposedCartAction[];
        source?: "gemini" | "rules";
        remainingQuota?: number | null;
        statusNote?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.reply) {
        setChatError(
          payload.error ??
            "Barista could not handle that message right now. Please try again.",
        );
        setSending(false);
        return;
      }

      const validProposals = (payload.proposedCartActions ?? []).filter((act) =>
        coffeeMap.has(act.slug),
      );

      const nextSource = payload.source === "gemini" ? "gemini" : "rules";
      setActiveSource(nextSource);
      if (typeof payload.remainingQuota === "number") {
        setRemainingQuota(payload.remainingQuota);
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${++msgCounterRef.current}`,
        role: "assistant",
        content: payload.reply,
        followUp: payload.followUp ?? null,
        layer: payload.layer,
        source: nextSource,
        recommendedSlugs: (payload.recommendedSlugs ?? []).filter((slug) =>
          coffeeMap.has(slug),
        ),
        proposedCartActions: validProposals,
        cartConfirmed: false,
        statusNote: payload.statusNote ?? null,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setChatError(
        "Could not reach /api/barista right now. Please try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendChatMessage(input);
  }

  const showQuickReplies = messages.length === 1;

  return (
    <section
      id="ai-barista"
      aria-labelledby="ai-barista-heading"
      className="reveal-up scroll-mt-28 border-t border-border pt-12"
    >
      <GlassCard padding="none" className="overflow-hidden">
        {/* Header Bar: Barista Identity + Compact Safety Filter Pills */}
        <div className="flex flex-col gap-4 border-b border-border bg-bg-elevated/70 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-accent-border shadow-sm">
                <Image
                  src="/images/barista/emily-avatar.png"
                  alt="Emily, Brewpath Barista"
                  width={48}
                  height={48}
                  priority
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="ai-barista-heading"
                    className="font-serif text-xl font-semibold tracking-tight text-fg sm:text-2xl"
                  >
                    Emily · Barista
                  </h2>
                  <Chip
                    variant={activeSource === "gemini" ? "accent" : "outline"}
                  >
                    {activeSource === "gemini"
                      ? "Gemini Barista"
                      : "Rules Barista"}
                  </Chip>
                  {remainingQuota !== null && (
                    <span className="text-xs font-medium text-fg-muted">
                      {remainingQuota}/20 daily AI picks left
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-fg-muted">
                  Safety-filtered across{" "}
                  <strong className="text-fg">{safePoolCount}</strong> eligible
                  drinks
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-fg-muted">
              <ShieldCheck
                className="h-3.5 w-3.5 text-accent-text"
                aria-hidden="true"
              />
              <span>Safety Guardrails Active</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div
              role="group"
              aria-label="Dietary and alcohol safety filters"
              className="flex flex-wrap items-center gap-2"
            >
              {ALLERGEN_OPTIONS.map((opt) => {
                const active = excludeAllergens.includes(opt.id);
                return (
                  <Chip
                    key={opt.id}
                    variant="outline"
                    selected={active}
                    onClick={() => toggleAllergen(opt.id)}
                  >
                    {active ? `✓ ${opt.label}` : opt.label}
                  </Chip>
                );
              })}

              <Chip
                variant="outline"
                selected={includeAlcohol}
                onClick={handleAlcoholToggle}
              >
                {includeAlcohol
                  ? "✓ 18+ Alcoholic Drinks"
                  : "18+ Alcoholic Drinks (Off)"}
              </Chip>
            </div>

            {includeAlcohol && (
              <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-accent-border bg-accent-soft px-3.5 py-1.5 text-xs font-medium text-accent-text">
                <input
                  type="checkbox"
                  checked={confirmedLegalAge}
                  onChange={(e) => setConfirmedLegalAge(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border accent-accent"
                />
                <span>
                  I confirm I am 18+ / legal drinking age to enable alcoholic
                  recommendations
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Scrollable Multi-Turn Message Feed */}
        <div
          ref={feedRef}
          aria-live="polite"
          aria-label="Barista conversation messages"
          className="flex max-h-[540px] flex-col gap-4 overflow-y-auto p-4 sm:p-6"
        >
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const matchedDrinks = (msg.recommendedSlugs ?? [])
              .map((slug) => coffeeMap.get(slug))
              .filter((c): c is CoffeeEntry => Boolean(c));
            const proposals = msg.proposedCartActions ?? [];

            return (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col gap-2",
                  isUser ? "items-end" : "items-start",
                )}
              >
                <div
                  data-barista-layer={msg.layer}
                  className={cn(
                    "max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[84%]",
                    isUser
                      ? "border border-accent-border bg-accent-soft text-fg"
                      : "editorial-card text-fg",
                  )}
                >
                  {!isUser && (
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent-text">
                        <Image
                          src="/images/barista/emily-avatar.png"
                          alt=""
                          width={20}
                          height={20}
                          aria-hidden="true"
                          className="h-5 w-5 rounded-full object-cover ring-1 ring-accent-border"
                        />
                        EMILY
                      </span>
                      {msg.layer && (
                        <span className="text-[10px] font-medium text-fg-muted">
                          · {msg.source === "gemini" ? "Gemini" : "Rules"}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-sm leading-relaxed text-fg sm:text-[15px]">
                    {msg.content}
                  </p>

                  {msg.followUp && (
                    <p className="mt-1.5 text-xs font-medium text-accent-text">
                      {msg.followUp}
                    </p>
                  )}

                  {msg.statusNote && (
                    <p className="mt-1.5 text-[11px] text-fg-muted">
                      {msg.statusNote}
                    </p>
                  )}

                  {/* Layer 2 Client-Confirmed Cart Proposal Card */}
                  {!isUser && proposals.length > 0 && (
                    <div
                      data-testid="barista-cart-proposal"
                      className="mt-3 rounded-2xl border border-accent-border bg-accent-soft/75 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-text">
                          <ShoppingBag
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {msg.cartConfirmed
                            ? "Added to Bag ✓"
                            : "Confirm & Add to Bag"}
                        </span>
                        <span className="text-[11px] text-fg-muted">
                          Standard default prep
                        </span>
                      </div>

                      <ul className="mt-2 space-y-1 text-sm font-medium text-fg">
                        {proposals.map((act) => {
                          const drink = coffeeMap.get(act.slug);
                          return (
                            <li
                              key={act.slug}
                              className="flex items-center justify-between gap-2"
                            >
                              <span>
                                {act.quantity} × {act.name}
                              </span>
                              <span className="text-xs font-normal text-fg-muted">
                                Regular ·{" "}
                                {drink?.temperature === "cold"
                                  ? "Iced"
                                  : "Hot"}
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-accent-border/40 pt-2.5">
                        {msg.cartConfirmed ? (
                          <Link
                            href="/cart"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>View &amp; Customize Cart</span>
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        ) : (
                          <Button
                            type="button"
                            variant="primary"
                            size="xs"
                            onClick={() => handleConfirmProposedCart(msg.id)}
                          >
                            <ShoppingBag
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Confirm Add to Bag</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Inline Recommended Drink Cards inside Barista bubble */}
                  {!isUser && matchedDrinks.length > 0 && (
                    <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {matchedDrinks.map((drink) => {
                        const chapterMeta = COFFEE_CHAPTERS.find(
                          (c) => c.id === drink.category,
                        );
                        const isJustAdded = addedSlugFeedback === drink.slug;

                        return (
                          <div
                            key={drink.slug}
                            data-chat-drink-slug={drink.slug}
                            data-chat-drink-category={drink.category}
                            className="flex flex-col justify-between gap-2.5 rounded-2xl border border-border bg-bg p-3"
                          >
                            <div className="flex items-center gap-3">
                              <CoffeeVisual
                                slug={drink.slug}
                                category={drink.category}
                                name={drink.name}
                                size="sm"
                                className="mx-0 h-16 w-16 shrink-0 sm:h-16 sm:w-16"
                              />
                              <div className="min-w-0 flex-1">
                                <span className="inline-block rounded-full border border-border bg-bg-elevated px-2 py-0.5 text-[10px] font-medium text-fg-muted">
                                  {chapterMeta?.shortLabel ?? drink.category}
                                </span>
                                <h3 className="mt-1 truncate font-serif text-base font-semibold text-fg">
                                  {drink.name}
                                </h3>
                              </div>
                            </div>

                            <p className="line-clamp-2 text-xs leading-relaxed text-fg-muted">
                              {drink.flavorNotes.slice(0, 2).join(" · ")} —{" "}
                              {drink.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <Button
                                type="button"
                                variant="glass"
                                size="xs"
                                onClick={() => handleQuickAddToCart(drink, 1)}
                                className="flex-1 whitespace-nowrap"
                              >
                                {isJustAdded ? (
                                  <>
                                    <Check
                                      className="h-3 w-3 text-accent-text"
                                      aria-hidden="true"
                                    />
                                    <span className="text-accent-text">
                                      Added ✓
                                    </span>
                                  </>
                                ) : (
                                  <span>+ Add to Cart</span>
                                )}
                              </Button>

                              <Link
                                href={`/order?drink=${encodeURIComponent(drink.slug)}`}
                                className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-full border border-accent-border bg-accent px-2.5 py-1 text-xs font-medium text-accent-ink transition-colors hover:bg-accent-hover motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <span>Customize</span>
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {showQuickReplies && !sending && (
            <div
              aria-label="Quick Barista suggestions"
              className="flex flex-wrap gap-2 pl-1"
            >
              {QUICK_REPLIES.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendChatMessage(prompt)}
                  className="cursor-pointer rounded-full border border-accent-border bg-accent-soft px-3.5 py-1.5 text-xs font-medium text-accent-text transition-colors hover:bg-accent hover:text-accent-ink motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {sending && (
            <div className="flex items-start">
              <div className="editorial-card inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-medium text-fg-muted">
                <Sparkles
                  className="h-3.5 w-3.5 animate-pulse text-accent-text motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>Emily is checking the roast shelf...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <div className="border-t border-border bg-bg-elevated/70 p-4 sm:px-6">
          {chatError && (
            <p
              role="alert"
              className="mb-3 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2 text-xs font-medium text-danger"
            >
              {chatError}
            </p>
          )}

          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-2 sm:gap-3"
          >
            <label htmlFor="barista-chat-input" className="sr-only">
              Message Emily, your Brewpath Barista
            </label>
            <input
              id="barista-chat-input"
              type="text"
              maxLength={300}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder="Ask Emily about a drink, describe your mood, or ask to prep your bag..."
              className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-60"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={sending || input.trim().length === 0}
              aria-label="Send message to Emily"
              className="shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </div>
      </GlassCard>
    </section>
  );
}
