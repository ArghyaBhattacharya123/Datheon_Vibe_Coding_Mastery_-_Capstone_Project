import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { GlassCard } from "@/components/ui/GlassCard";

const SAMPLE_EXCHANGES = [
  {
    question: "1. What kind of moment are you brewing for?",
    answer: "A slow afternoon reset—warm, comforting, not too intense.",
  },
  {
    question: "2. How do you feel about milk and sweetness?",
    answer: "I usually order a latte, and like gentle caramel sweetness.",
  },
  {
    question: "3. Which flavor notes sound inviting today?",
    answer: "Toasted nuts or milk chocolate, nothing sharply bitter.",
  },
] as const;

const MATCH_NOTES = ["Toasted Hazelnut", "Soft Caramel", "Silky Texture"] as const;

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
              AI Barista
            </p>
            <Chip variant="accent">Preview: coming soon</Chip>
          </div>
          <h2
            id="ai-barista-heading"
            className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
          >
            A calm conversation, never a quiz show
          </h2>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: static 3-question diagnostic sample chat */}
        <div
          aria-label="Sample AI Barista conversation"
          className="editorial-card flex flex-col justify-between gap-4 rounded-3xl p-5 sm:p-7 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2 text-sm font-medium text-fg">
              <MessageCircle
                className="h-4 w-4 text-accent-text"
                aria-hidden="true"
              />
              <span>Sample Dialogue</span>
            </div>
            <span className="text-xs font-medium text-fg-muted">
              Preview: coming soon
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {SAMPLE_EXCHANGES.map((exchange) => (
              <div key={exchange.question} className="flex flex-col gap-2">
                <p className="w-fit max-w-[92%] rounded-2xl rounded-tl-sm border border-border bg-bg px-4 py-2.5 text-sm font-medium text-fg">
                  {exchange.question}
                </p>
                <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm border border-accent-border bg-accent-soft px-4 py-2.5 text-sm text-fg">
                  {exchange.answer}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: focal liquid-glass sample recommendation card */}
        <GlassCard
          as="aside"
          padding="lg"
          interactive
          aria-label="Sample recommendation card"
          className="flex flex-col justify-between lg:col-span-5"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-accent-text">
                Sample Match
              </span>
              <Chip variant="outline">Preview: coming soon</Chip>
            </div>

            <h3 className="mt-4 text-2xl font-semibold text-fg sm:text-3xl">
              Maple Oat Cortado
            </h3>
            <p className="mt-1.5 text-xs font-medium uppercase tracking-wider text-fg-muted">
              Double espresso · Equal steamed oat milk · Touch of maple
            </p>

            <p className="mt-4 text-sm leading-relaxed text-fg-muted sm:text-base">
              Think of this as a cozier, more concentrated cousin to your usual
              latte—velvety steamed oat milk softens the roast while letting
              warm caramel notes linger.
            </p>
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <p className="text-xs font-medium uppercase tracking-widest text-fg-muted">
              Why it fits
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {MATCH_NOTES.map((note) => (
                <Chip key={note} variant="glass">
                  {note}
                </Chip>
              ))}
            </div>

            {showOrderCta && (
              <div className="mt-5">
                <Link
                  href="/order?drink=cortado"
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "w-full sm:w-auto",
                  })}
                >
                  <span>Order Sample Match</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
