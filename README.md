# Brewpath — Coffee Discovery & AI Barista

An interactive digital coffeehouse built for everyday coffee drinkers who usually order the same latte or cappuccino and want to explore espresso, filter, and café classics by mood and taste without feeling lost.

## Task 1 Features (3-Page Flow)

- **`/` — Overview & Penetrable Sign-In / Sign-Up Gateway:** Hero with custom SVG/CSS steaming coffee cup illustration, 3-card problem breakdown, 3-step *How It Works* rail, static *AI Barista* diagnostic preview (`Preview: coming soon`), and a liquid-glass Sign In / Create Account card with Zod validation and a one-click **Quick Demo Enter** (`localStorage` mock session) routing to `/explore`.
- **`/explore` — Coffee Discovery Workspace:** Workspace header displaying the signed-in explorer name (or `Guest Explorer`), quick navigation to `/order`, and `Sign Out`; the full 111-drink interactive **Coffee Book** (`Hot & Warm`, `Cold & Iced`, `Alcoholic` marked `18+`) with sub-category filters, 3D `rotateY` page turns, solid-surface `Details` card flips (`inert` hidden faces), swipe/keyboard/search support, and **Order This Drink** buttons on both faces; plus the *AI Barista* preview with **Order Sample Match**.
- **`/order` — Mock Order & Checkout Gateway:** Reads `?drink=<slug>` from the URL (defaulting to the first catalog drink) with a full 111-drink selector, interactive customization chips (`Size`, `Milk`, `Sweetness`, `Temperature`, `Barista Note`), simulated price breakdown, a 600ms mock checkout transition to an Order Confirmation card (`BP-XXXX`), and local persistence in `brewpath_mock_orders`.
- **Shared Theme & Sticky Glass Navbar:** `next-themes` (`Oat Milk / Daylight` and `Dark Roast Espresso / Night`), `SkyBackground`, animated `SunToggle`, active-route highlighting across `/`, `/explore`, and `/order`, and `prefers-reduced-motion` support.

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4 with CSS custom property tokens in `app/globals.css`
- **Typography:** `Fraunces` (headings) and `Plus Jakarta Sans` (body) via `next/font/google`
- **Theme, Animation, Validation, Icons:** `next-themes`, `motion`, `zod`, `lucide-react`

## Folder Structure

```text
├── app/
│   ├── explore/page.tsx     # /explore Coffee Book workspace
│   ├── order/page.tsx       # /order mock checkout gateway
│   ├── globals.css          # Theme palettes, liquid glass, 3D book & reduced-motion rules
│   ├── icon.svg             # Coffee cup favicon
│   ├── layout.tsx           # Fonts, metadata, ThemeProvider, SkyBackground, Navbar
│   ├── opengraph-image.png  # Social preview card
│   └── page.tsx             # / landing & penetrable auth gateway
├── components/
│   ├── explore/             # ExploreWorkspaceBar
│   ├── landing/             # Navbar, HeroSection, CoffeeCupIllustration, ProblemSection, HowItWorksSection, AiBaristaTeaser, AuthGatewayCard, Footer
│   ├── menu/                # CoffeeBook, CoffeeBookPageCard
│   ├── order/               # OrderGateway
│   ├── theme/               # ThemeProvider, SkyBackground, SunToggle
│   └── ui/                  # GlassCard, Button, Chip
├── data/
│   └── coffees.ts           # Typed catalog of 111 coffee & coffee-cocktail entries
├── docs/
│   ├── PROMPT.md            # System direction and Parts 1–6 prompts
│   └── screenshots/         # Light & dark theme captures
├── lib/
│   ├── auth.ts              # Zod auth schemas & localStorage mock session helpers
│   ├── cn.ts                # Class name utility
│   ├── orders.ts            # Mock pricing, customization options & brewpath_mock_orders helpers
│   └── site.ts              # Brand name & navigation route constants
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
| **Task 1** | 3-page frontend flow (`/`, `/explore`, `/order`), Oat Milk / Dark Roast theme system, interactive Coffee Book (111 drinks), mock auth & local order gateway | **Done** |
| **Task 2** | Supabase database persistence for auth, tasting journal, and saved orders | Planned |
| **Task 3** | Gemini API integration for the live conversational AI Barista | Planned |
| **Task 4** | Production deployment and environment configuration on Vercel | Planned |
