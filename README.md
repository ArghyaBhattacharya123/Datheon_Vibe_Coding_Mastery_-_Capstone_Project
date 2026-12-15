# Brewpath — Coffee Discovery & AI Barista

An interactive digital coffeehouse built for everyday coffee drinkers who usually order the same latte or cappuccino and want to discover espresso, filter, cold-extracted, and spirited coffee classics by mood, ingredients, and dietary profile—without feeling lost.

## Architecture Overview

```text
Next.js 16 App Router + proxy.ts (CSP, Security Headers & Route Guard)
   ├── Server & Client Auth (@supabase/ssr + Supabase Auth Email/Password + /auth/callback)
   ├── Postgres + RLS + Realtime (waitlist, brew_entries, recommendations, mock_orders, ai_usage)
   ├── Deterministic Safety Engine (lib/barista-rules.ts — alcohol & allergen gates first)
   └── Server-Side Gemini AI Barista (/api/barista + @google/genai + consume_ai_quota fallback)
```

## Key Features Implemented

- **`/` — Storytelling Landing, Scroll Motion & Supabase Auth Gateway:**
  - Editorial hero with custom SVG/CSS steaming espresso cup, problem breakdown, 3-step *How It Works*, live **Emily AI Barista** showcase & 4 direct feature links (`/explore`, `/explore#ai-barista`, `/journal`, `/order`), scroll-linked animations (`CoffeeZigzagStream` & `CoffeeScrollClock`), and live **Supabase Email + Password Auth** (`AuthGatewayCard` with Zod min 8-character password validation and email confirmation flow via `/auth/callback`).
- **`/explore` — 3-Volume Interactive Coffee Book (111 Drinks) + Live AI Barista:**
  - Three physical hardcover volumes (**Volume I · Hot & Warm (48)**, **Volume II · Cold & Iced (29)**, **Volume III · Alcoholic · 18+ (34)**) with custom watercolor cover illustrations, 3D cover-swing transitions, and `111/111` custom transparent PNG illustrations (`<CoffeeVisual />`).
  - Tap-to-flip tasting cards with specs (`Ratio`, `Roast`, `Caffeine`, `Origin`), itemized `ingredients`, highlighted `dietaryNotes`, `customizable` options, live **`Add to Cart` $\leftrightarrow$ `[ − qty + ]`** steppers, **Order This Drink ->**, and one-tap **Save to Journal**.
  - **Safety-First AI Barista (`AiBaristaCard` + `/api/barista`):** Applies deterministic alcohol (`18+` opt-in + confirmation) and allergen (`Dairy-Free`, `Egg-Free`, `Nut-Free`, `Soy-Free`) safety filters first via `lib/barista-rules.ts`, checks atomic Supabase `consume_ai_quota` (`20/24h` rolling limit), constrains `@google/genai` to safe candidates, and automatically falls back to `Rules Barista` on guest mode, quota exhaustion, timeouts, or unsafe outputs.
- **`/journal` — Real-Time Personal Brew Journal (Protected):**
  - Full CRUD on Supabase `brew_entries` isolated by RLS (`(select auth.uid()) = user_id`), live cross-tab `supabase_realtime` sync deduplicated by `id`, `1–5` star rating selector, and tasting notes.
- **`/cart`, `/order` & `/orders` — Server-Validated Idempotent Mock Orders:**
  - Guest-friendly `brewpath_cart` (`localStorage`) preserved across sign-in, click-to-customize drawers (`Size`, `Milk`, `Sweetness`, `Temperature`, `Barista Note`), and idempotent server-priced checkout via Supabase RPC `place_mock_order` (verifying `order_code` & `total_amount` strictly in SQL).
  - `/orders` queries authenticated user history from `mock_orders` with one-tap **Reorder** back into `/cart`.
- **Security & Dual Themes:**
  - `proxy.ts` refreshes auth claims via `getClaims()` and redirects unauthenticated visitors from `/journal`, `/account`, and `/orders` back to `/`.
  - `next.config.ts` enforces strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.
  - Oat Milk / Daylight and Dark Roast Espresso / Night palettes via `next-themes`, `SkyBackground`, and `SunToggle`.

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, React `19.3.1`, TypeScript)
- **Backend, Auth & Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`, Postgres RLS, Realtime, `SECURITY DEFINER` RPCs)
- **AI:** `@google/genai` (server-side Gemini recommendation layer with deterministic rules fallback)
- **Styling, Animation, Validation, Icons:** Tailwind CSS v4 (`app/globals.css` CSS custom properties), `next-themes`, `motion`, `zod`, `lucide-react`

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Scope | Description |
| -------- | ----- | ----------- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client & Server | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public / Client & Server | Supabase publishable (`anon`) key — **never** use a `service_role` key |
| `GEMINI_API_KEY` | Server-only (`app/api/barista/route.ts`) | Google AI Studio / Gemini API key |
| `GEMINI_MODEL` | Server-only | Primary Gemini model (defaults/falls back cleanly to `gemini-3.5-flash-lite`) |
| `NEXT_PUBLIC_SITE_URL` | Optional (Production) | Canonical deployment URL for social preview metadata |

## Setup & Local Development

```bash
npm install
cp .env.example .env.local
# Fill in your Supabase URL, Supabase Publishable Key, and GEMINI_API_KEY in .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run verification checks locally:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

## Vercel Deployment Steps

1. Import this GitHub repository into **Vercel** (Framework Preset: **Next.js**).
2. Add the environment variables from above in **Vercel → Project Settings → Environment Variables** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and optional `NEXT_PUBLIC_SITE_URL`).
3. In **Supabase Dashboard → Authentication → URL Configuration**, add your production Vercel domain (`https://<your-app>.vercel.app/auth/callback`) and preview URLs to **Redirect URLs** and update **Site URL** so email verification links redirect cleanly.
4. Deploy `main` and verify `/`, `/explore`, `/cart`, `/order`, `/journal`, and `/orders` over HTTPS.

## Folder Structure

```text
├── app/
│   ├── account/page.tsx         # /account profile & dietary preferences (protected)
│   ├── api/barista/route.ts     # Server-side AI Barista (rules filter + quota + Gemini + fallback)
│   ├── auth/callback/route.ts   # Supabase PKCE email verification session exchange
│   ├── cart/page.tsx            # /cart click-to-customize queue & server-priced checkout
│   ├── explore/page.tsx         # /explore 3-volume Coffee Book & AI Barista workspace
│   ├── journal/page.tsx         # /journal real-time personal Brew Journal (protected)
│   ├── order/page.tsx           # /order single-drink customization gateway
│   ├── orders/page.tsx          # /orders server-verified order history & reorder (protected)
│   ├── globals.css              # Theme palettes, liquid glass, 3D book & stream tokens
│   ├── icon.svg                 # Coffee cup favicon
│   ├── layout.tsx               # Fonts, metadata, ThemeProvider, SkyBackground, Navbar
│   ├── opengraph-image.png      # Social preview card
│   └── page.tsx                 # / landing story, scroll motion & Supabase auth gateway
├── components/
│   ├── account/                 # AccountWorkspace
│   ├── cart/                    # CartWorkspace
│   ├── journal/                 # BrewJournalWorkspace (realtime CRUD)
│   ├── landing/                 # Navbar, SidebarDrawer, HeroSection, ScrollMotion, AuthGatewayCard, Footer
│   ├── menu/                    # CoffeeBook, CoffeeBookPageCard, AiBaristaCard
│   ├── order/                   # OrderGateway
│   ├── orders/                  # OrdersWorkspace
│   ├── theme/                   # ThemeProvider, SkyBackground, SunToggle
│   └── ui/                      # GlassCard, Button, Chip, CoffeeVisual
├── data/
│   └── coffees.ts               # Enriched typed catalog of 111 drinks
├── docs/
│   ├── PROMPT.md                # System direction and complete part-by-part build log
│   ├── SECURITY_AUDIT.md        # Final adversarial audit & production readiness report
│   └── screenshots/             # Light & dark theme captures
├── lib/
│   ├── supabase/                # client.ts, server.ts, proxy.ts
│   ├── barista/                 # Layered NLP pipeline (normalize, intent, cart-parser, pipeline)
│   ├── auth.ts                  # Zod auth schemas & Supabase useSupabaseUser / signOutUser
│   ├── barista-rules.ts         # Deterministic alcohol/allergen filter & mood scorer
│   ├── cart.ts                  # Reactive brewpath_cart store & UI price estimators
│   ├── cn.ts                    # Class name utility
│   ├── coffee-images.ts         # Image availability set & fallback chain
│   ├── journal.ts               # brew_entries schema, insert helper & Realtime deduplication
│   ├── orders.ts                # place_mock_order RPC wrapper & mock_orders queries
│   ├── preferences.ts           # Reactive brewpath_preferences store
│   ├── search.ts                # Cross-route Navbar <-> CoffeeBook search store
│   ├── site.ts                  # Brand name & route constants
│   └── waitlist.ts              # Supabase waitlist insert helper (no .select(), 23505 handling)
├── public/images/
│   ├── barista/                 # Custom transparent Emily AI Barista mascot emblem
│   ├── coffees/                 # 114 transparent PNGs (111 drinks + 3 defaults)
│   └── covers/                  # 3 vertical 3:4 watercolor volume covers
├── supabase/migrations/         # 001_init.sql - 004_barista_rate_limit.sql
├── proxy.ts                     # Next.js 16 Proxy session refresh & protected route redirects
├── next.config.ts               # Cache Components, devIndicators: false, Security Headers & CSP
├── .env.example                 # Environment variable template
└── AGENTS.md                    # Project engineering & verification rules
```

## Theme Screenshots

### Landing Page (Oat Milk / Daylight)

![Oat Milk / Daylight landing page](docs/screenshots/oat-milk-light.png)

### Landing Page (Dark Roast Espresso / Night)

![Dark Roast Espresso / Night landing page](docs/screenshots/dark-roast-night.png)

### 3-Volume Coffee Book (`/explore`)

![Coffee Book in Oat Milk theme](docs/screenshots/explore-book-light.png)

![Coffee Book in Dark Roast theme](docs/screenshots/explore-book-dark.png)

### Emily AI Barista (`/explore#ai-barista`)

![Emily Barista in Dark Roast theme](docs/screenshots/emily-barista-dark.png)

![Emily Barista in Oat Milk theme](docs/screenshots/emily-barista-light.png)

### Cart & Drink Customizer (`/cart`)

![Cart and Customizer in Dark Roast theme](docs/screenshots/cart-customizer-dark.png)

## Capstone Roadmap

| Task | Scope | Status |
| ---- | ----- | ------ |
| **Task 1** | Multi-page App Router UX, Oat Milk / Dark Roast theme system, 3-volume 3D Coffee Book (`111` drinks + custom PNG illustrations & covers), tap-to-flip cards, and live `- qty +` cart steppers | **Done** |
| **Task 2** | Supabase SSR Auth + `/auth/callback`, `proxy.ts` protection, `waitlist`, real-time `/journal` (`brew_entries` + strict RLS), and idempotent server-priced `/order` & `/cart` via `place_mock_order` | **Done** |
| **Task 3** | Deterministic safety-first rules barista (`lib/barista-rules.ts`) + server-side `@google/genai` (`/api/barista`), atomic `consume_ai_quota`, `recommendations` persistence, CSP/headers & [Security Audit](docs/SECURITY_AUDIT.md) | **Done** |
| **Task 4** | Live Vercel deployment (`NEXT_PUBLIC_SITE_URL`, production redirect allowlist), telemetry & BI discovery analytics | Ready for Deployment |
