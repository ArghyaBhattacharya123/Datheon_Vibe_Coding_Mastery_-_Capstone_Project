const PROBLEM_CARDS = [
  {
    index: "01",
    title: "Too many names",
    body: "Cortado, flat white, piccolo, macchiato. Café boards read like an index without telling you how drinks differ.",
  },
  {
    index: "02",
    title: "Not knowing what is in them",
    body: "Menus rarely spell out the milk-to-espresso balance, sweetness, or roast intensity before your cup hits the counter.",
  },
  {
    index: "03",
    title: "Not knowing what suits your mood",
    body: "A quiet rainy afternoon calls for a different drink than a brisk Monday morning, yet you still default to your safe order.",
  },
] as const;

export function ProblemSection() {
  return (
    <section
      aria-labelledby="problem-heading"
      className="reveal-up grid grid-cols-1 gap-8 border-t border-border pt-12 lg:grid-cols-12 lg:gap-10"
    >
      <div className="min-w-0 lg:col-span-4">
        <p className="text-xs font-medium uppercase tracking-widest text-accent-text">
          The Problem
        </p>
        <h2
          id="problem-heading"
          className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl"
        >
          Why café menus make you order on autopilot
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-fg-muted sm:text-base">
          Most people know two or three drinks well, not because they lack
          curiosity, but because menus were never written for explorers.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:col-span-8">
        {PROBLEM_CARDS.map((card, idx) => (
          <article
            key={card.index}
            className={`editorial-card reveal-up reveal-delay-${idx + 1} group flex flex-col gap-2 rounded-3xl p-5 transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none sm:flex-row sm:items-start sm:gap-5 sm:p-6`}
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent-border bg-accent-soft font-serif text-sm font-semibold text-accent-text">
              {card.index}
            </span>
            <div className="min-w-0">
              <h3 className="text-xl font-semibold text-fg">{card.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted sm:text-base">
                {card.body}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
