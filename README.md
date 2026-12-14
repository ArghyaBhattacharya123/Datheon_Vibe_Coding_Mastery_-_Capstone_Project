# Brewpath — Coffee Discovery & AI Barista

An interactive digital coffeehouse built for everyday coffee drinkers who usually order the same latte or cappuccino and want to explore espresso, filter, and café classics by mood and taste without feeling lost.

## Task 1 Features

- **Dual Theme System (`next-themes`):** Class-based light (**Oat Milk / Daylight**) and dark (**Dark Roast Espresso / Night**) palettes defaulting to system preference with no theme flash or hydration warnings.
- **Animated `SunToggle` & `SkyBackground`:** Miniature sky button where the sun sets below the horizon and a crescent moon with stars rises over 600ms (animating `transform` and `opacity` only), paired with fixed morning and night sky layers that crossfade via `opacity` and switch instantly under `prefers-reduced-motion`.
- **Sticky Liquid-Glass Navigation:** Single-constant brand logo (`Brewpath` in `lib/site.ts`), section links (`How It Works`, `Coffee Book`, `Tasting Club`), theme toggle, and an accessible 360px mobile menu that closes on link tap or `Escape`.
- **Editorial Landing Page:** Asymmetric hero with custom SVG/CSS steaming coffee cup illustration, 3-card problem breakdown, 3-step *How It Works* rail, and a static *AI Barista* diagnostic preview (`Preview: coming soon`).
- **Interactive Coffee Book (`18` Drinks):** Three chapters (`Hot & Warm`, `Cold & Iced`, `Alcoholic` marked `18+ / Legal drinking age`), two-page desktop spreads vs. single-page mobile view, 3D `rotateY` page turns and solid-surface `Details` card flips with `inert` hidden faces, Previous/Next controls, swipe, arrow-key support, and live search with empty state.
- **Tasting Club Preview Waitlist:** Client-side Zod validation on blur and submit, inline field-linked errors with focus-first-error handling, `idle` / `submitting` / `success` / `error` states, double-submit protection, and an honest preview celebration via `lib/waitlist.ts` (no data stored yet).

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4 with CSS custom property tokens in `app/globals.css`
- **Typography:** `Fraunces` (headings) and `Plus Jakarta Sans` (body) via `next/font/google`
- **Theme, Animation, Validation, Icons:** `next-themes`, `motion`, `zod`, `lucide-react`

## Folder Structure

```text
├── app/
│   ├── globals.css          # Theme palettes, liquid glass, 3D book & reduced-motion rules
│   ├── icon.svg             # Coffee cup favicon
│   ├── layout.tsx           # Fonts, metadata, ThemeProvider, SkyBackground, Navbar
│   ├── opengraph-image.png  # Social preview card
│   └── page.tsx             # Landing page composition
├── components/
│   ├── landing/             # Navbar, HeroSection, CoffeeCupIllustration, ProblemSection, HowItWorksSection, AiBaristaTeaser, Footer
│   ├── menu/                # CoffeeBook, CoffeeBookPageCard
│   ├── theme/               # ThemeProvider, SkyBackground, SunToggle
│   ├── ui/                  # GlassCard, Button, Chip
│   └── waitlist/            # TastingClubForm
├── data/
│   └── coffees.ts           # Typed catalog of 18 coffee & coffee-cocktail entries
├── docs/
│   ├── PROMPT.md            # System direction and Parts 1–5 prompts
│   └── screenshots/         # Light & dark theme captures
├── lib/
│   ├── cn.ts                # Class name utility
│   ├── site.ts              # Brand name & navigation constants
│   └── waitlist.ts          # Zod schema & demo Tasting Club submit handler
├── .env.example             # Environment variable template (none needed for Task 1)
└── AGENTS.md                # Project engineering & verification rules
```

## How to Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To run lint and verify the production build:

```bash
npm run lint
npm run build
npm run start
```

## Theme Screenshots

### Oat Milk / Daylight

![Oat Milk / Daylight theme](docs/screenshots/oat-milk-light.png)

### Dark Roast Espresso / Night

![Dark Roast Espresso / Night theme](docs/screenshots/dark-roast-night.png)

## Capstone Roadmap

| Task | Scope | Status |
| ---- | ----- | ------ |
| **Task 1** | Responsive landing page, Oat Milk / Dark Roast theme system, interactive Coffee Book (18 drinks), Tasting Club preview waitlist | **Done** |
| **Task 2** | Supabase database persistence for Tasting Club signups and tasting journal entries | Planned |
| **Task 3** | Gemini API integration for the live conversational AI Barista | Planned |
| **Task 4** | Production deployment and environment configuration on Vercel | Planned |
