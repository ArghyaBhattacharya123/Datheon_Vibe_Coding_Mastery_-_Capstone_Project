import { NotebookPen, SlidersHorizontal, Sparkles } from "lucide-react";

const STEPS = [
  {
    step: "Step 01",
    title: "Chat with Emily or browse",
    description:
      "Tell Emily the mood or flavors you want, filter out any allergens, or flip through the 3-volume Coffee Book.",
    icon: SlidersHorizontal,
  },
  {
    step: "Step 02",
    title: "Match and customize",
    description:
      "Compare espresso-to-milk ratios, roast level, and flavor notes, then dial in size, milk, sweetness, and temperature.",
    icon: Sparkles,
  },
  {
    step: "Step 03",
    title: "Save to your Brew Journal",
    description:
      "Keep notes and 1-to-5 star ratings on what you loved, with small tweaks like oat milk or iced, synced live across your tabs.",
    icon: NotebookPen,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="reveal-up scroll-mt-28 border-t border-border pt-12"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
          How It Works
        </p>
        <h2
          id="how-it-works-heading"
          className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
        >
          Three quiet steps from mood to cup
        </h2>
      </div>

      <ol className="relative mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-10 right-10 top-6 hidden border-t border-dashed border-accent-border md:block"
        />

        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <li
              key={item.step}
              className={`reveal-up reveal-delay-${idx + 1} relative flex flex-col`}
            >
              <div className="relative z-10 inline-flex w-fit items-center gap-2 rounded-full border border-accent-border bg-bg-elevated px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-text shadow-sm">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.step}</span>
              </div>

              <h3 className="mt-4 text-xl font-semibold text-fg sm:text-2xl">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted sm:text-base">
                {item.description}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
