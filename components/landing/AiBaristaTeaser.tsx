import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  NotebookPen,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";

const SAMPLE_EXCHANGES = [
  {
    role: "guest" as const,
    text: "I already had a heavy latte this morning. Want something light, citrusy, and dairy-free.",
  },
  {
    role: "emily" as const,
    text: "Try an Espresso Tonic or Flash Brew! Both keep things crisp, bright, and completely dairy-free.",
  },
  {
    role: "guest" as const,
    text: "Prep 2 espressos and 3 iced coffees for my bag too, please.",
  },
  {
    role: "emily" as const,
    text: "Ready whenever you are! Tap Confirm Add to Bag below and I'll queue them for /cart.",
  },
] as const;

const LIVE_FEATURES = [
  {
    title: "111-Drink Interactive Coffee Book",
    description:
      "Flip through 3 watercolor hardcover volumes (Hot, Cold, Alcoholic 18+) with ingredients, ratios, and live bag steppers.",
    href: "/explore",
    cta: "Explore the Coffee Book",
    icon: BookOpen,
  },
  {
    title: "Emily AI Barista",
    description:
      "Conversational mood & flavor matching with allergen/18+ guardrails and natural-language bag prep.",
    href: "/explore#ai-barista",
    cta: "Chat with Emily",
    icon: Sparkles,
  },
  {
    title: "Personal Brew Journal",
    description:
      "Log 1 to 5 star tastings, edit notes inline, and sync favorites in real time across tabs.",
    href: "/journal",
    cta: "Open Brew Journal",
    icon: NotebookPen,
  },
  {
    title: "Custom Drink Builder & Order History",
    description:
      "Customize cup size, milk, sweetness, and barista notes on /order or /cart, then reorder favorites on /orders.",
    href: "/order",
    cta: "Customize a Drink",
    icon: ShoppingBag,
  },
] as const;

export function AiBaristaTeaser({
  showOrderCta = false,
}: {
  showOrderCta?: boolean;
}) {
  return (
    <section
      aria-labelledby="ai-barista-heading"
      className="reveal-up scroll-mt-28 border-t border-border pt-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
              Live Tasting Room
            </p>
            <Chip variant="accent">Ready to Explore</Chip>
          </div>
          <h2
            id="ai-barista-heading"
            className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
          >
            Meet Emily, your AI coffeehouse barista
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted sm:text-base">
            Every feature below is live now. Discover new drinks with Emily,
            flip through 111 illustrated cups, save tastings to your Brew
            Journal, and build custom orders.
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Live Emily Conversational Preview */}
        <div
          aria-label="Emily AI Barista conversation showcase"
          className="editorial-card flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-7 lg:col-span-6"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border pb-3.5">
            <div className="flex items-center gap-3">
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-accent-border">
                <Image
                  src="/images/barista/emily-avatar.png"
                  alt="Emily, Brewpath AI Barista"
                  width={40}
                  height={40}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="font-serif text-base font-semibold text-fg">
                  Emily Barista
                </p>
                <p className="text-xs text-fg-muted">
                  Your AI Barista, at your service.
                </p>
              </div>
            </div>
            <Chip variant="outline">Interactive on /explore</Chip>
          </div>

          <div className="flex flex-col gap-3">
            {SAMPLE_EXCHANGES.map((item, idx) => (
              <div
                key={idx}
                className={
                  item.role === "guest"
                    ? "ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm border border-accent-border bg-accent-soft px-4 py-2.5 text-sm text-fg"
                    : "w-fit max-w-[92%] rounded-2xl rounded-tl-sm border border-border bg-bg px-4 py-2.5 text-sm text-fg"
                }
              >
                {item.text}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Link
              href="/explore#ai-barista"
              className={buttonClasses({
                variant: "primary",
                size: "sm",
              })}
            >
              <span>Chat with Emily</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {showOrderCta && (
              <Link
                href="/order?drink=cortado"
                className={buttonClasses({
                  variant: "glass",
                  size: "sm",
                })}
              >
                <span>Try a Cortado</span>
              </Link>
            )}
          </div>
        </div>

        {/* Right: Live Feature Directory Card */}
        <GlassCard
          as="aside"
          padding="lg"
          aria-label="Live Brewpath features"
          className="flex flex-col justify-between gap-4 lg:col-span-6"
        >
          <div>
            <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
              Explore Everything Live
            </span>
            <h3 className="mt-1.5 font-serif text-2xl font-semibold text-fg">
              Four tools built for coffee explorers
            </h3>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {LIVE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <li
                  key={feat.title}
                  className="editorial-card flex flex-col justify-between gap-3 rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-accent-text">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <h4 className="font-serif text-base font-semibold leading-snug text-fg">
                        {feat.title}
                      </h4>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">
                      {feat.description}
                    </p>
                  </div>

                  <Link
                    href={feat.href}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{feat.cta}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </GlassCard>
      </div>
    </section>
  );
}
