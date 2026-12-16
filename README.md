# Brewpath — Coffee Discovery & AI Barista

[![Live Demo](https://img.shields.io/badge/Live%20Demo-brewpath.vercel.app-c27a3d?style=for-the-badge)](https://brewpath.vercel.app/)

**Live Demo:** [https://brewpath.vercel.app/](https://brewpath.vercel.app/)

An interactive digital coffeehouse built for everyday coffee drinkers who usually order the same latte or cappuccino and want to discover espresso, filter, cold-extracted, and spirited coffee classics by mood, ingredients, and dietary profile—without feeling lost.

## Architecture Overview

```text
Next.js 16 App Router (Vercel) + proxy.ts (CSP, Security Headers & Admin/User Route Guards)
   ├── Server & Client Auth (@supabase/ssr + Supabase Auth Email/Password + /auth/callback)
   ├── Postgres + RLS + Realtime (waitlist, brew_entries, recommendations, mock_orders, ai_usage, admin_registry, barista_rate_limits)
   ├── 6-Layer Emily AI Barista (/api/barista: Zod + PG Rate Limit -> Typo NLP -> Bag Proposal -> Intent Gate + Rules -> @google/genai + Quota)
   └── Single-Admin Console (/admin & /api/admin/* via authenticated SECURITY DEFINER RPCs)
```

## Key Features Implemented

- **111-Drink Interactive 3-Volume Coffee Book (`/explore`):**
  - Three physical hardcover volumes (**Hot & Warm (48)**, **Cold & Iced (29)**, **Alcoholic · 18+ (34)**) with custom watercolor covers (`volume-hot.png`, `volume-cold.png`, `volume-alcoholic.png`), 3D cover-swing transitions, tactile page flips, instant cross-route search, flavor/mood discovery, and `111/111` custom transparent PNG illustrations (`<CoffeeVisual />`).
  - Tap-to-flip tasting cards with specs (`Ratio`, `Roast`, `Caffeine`, `Origin`), itemized `ingredients`, highlighted `dietaryNotes`, `customizable` options, live **`Add to Cart` ↔ `[ − qty + ]`** steppers, **Order This Drink ->**, and one-tap **Save to Journal**.
- **Emily AI Barista (`/explore#ai-barista` & `/api/barista`):**
  - **6-layer conversational hospitality pipeline** featuring Postgres-backed rate limiting, zero-dependency typo-tolerant catalog lookup (`"espreso"` → `"Espresso"`), deterministic allergen (`Dairy-Free`, `Egg-Free`, `Nut-Free`, `Soy-Free`) & `18+` safety gates, Layer 3 coffee-scope deflection, client-confirmed cart proposals (`Confirm Add to Bag`), and constrained `@google/genai` personalization gated behind atomic `consume_ai_quota` (`20/24h`) with automatic `Rules` fallback.
- **Real-Time Brew Journal & Idempotent Cart/Orders (`/journal`, `/cart`, `/order`, `/orders`):**
  - Full CRUD on Supabase `brew_entries` isolated by strict RLS (`(select auth.uid()) = user_id`) with live cross-tab `supabase_realtime` sync deduplicated by `id` and `1–5` star ratings.
  - Guest-friendly `brewpath_cart` preserved across sign-in, interactive customizer drawers (`Size`, `Milk`, `Sweetness`, `Temperature`, `Barista Note`), server-priced idempotent checkout via Supabase RPC `place_mock_order`, and `/orders` history with one-tap **Reorder**.
- **Single-Admin Management Console (`/admin` & `/api/admin/*`):**
  - Database-enforced singleton admin assignment via `public.admin_registry` (`singleton_key boolean primary key default true check (singleton_key = true)`), assigned strictly by a trusted database operator in the SQL Editor (`supabase/migrations/006_admin_trusted.sql`, zero public self-assignment or app-level admin deletion).
  - Protected in `proxy.ts`, server components (`app/admin/page.tsx`), API routes, and Postgres `SECURITY DEFINER` RPCs verifying `auth.uid()` against `admin_registry`—providing database overview metrics, single/bulk history cleanup (`Orders`, `Brew Journal`, `AI Picks`, `Waitlist`), and non-admin user deletion with cascade.
- **Storytelling Landing, Dual Themes & Security (`/`):**
  - Custom SVG/CSS steaming espresso cup hero, problem breakdown, *How It Works*, live **Emily AI Barista** showcase, scroll-linked animations (`CoffeeZigzagStream` & `CoffeeScrollClock`), Supabase Auth gateway (`AuthGatewayCard`), Oat Milk / Daylight & Dark Roast Espresso / Night palettes (`next-themes`), and strict HTTP Security Headers / CSP in `next.config.ts`.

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
│   ├── admin/page.tsx           # /admin single-admin management console (admin-protected)
│   ├── api/admin/               # Server-verified admin overview, cleanup & user delete APIs
│   ├── api/barista/route.ts     # 6-layer Emily AI Barista endpoint (rules, quota, Gemini, fallback)
│   ├── api/waitlist/route.ts    # Rate-limited Tasting Club signup endpoint (5 req / 15 min)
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
│   ├── admin/                   # AdminDashboardWorkspace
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
│   ├── admin.ts & admin-server.ts # Single-admin client RPC helpers & server verification guard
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
├── supabase/migrations/         # 001_init.sql - 008_inr_drink_pricing.sql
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

## Security Audit Summary

Full verification details (including **PASS**, **UNRESOLVED**, and **FREE-TIER LIMITATION** evidence) are maintained in [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md). Current verified state after `007_lock_direct_mutations.sql`:

| Area | Status | Notes |
| ---- | ------ | ----- |
| **Secret, Git History & Supply-Chain Hygiene** | **PASS** | `GEMINI_API_KEY` is server-only in `/api/barista`; full `48`-commit git history scan found zero leaked keys or `service_role` code usage; `npm audit` reported `0` vulnerabilities across `491` dependencies (`next@16.5.1`, `react@19.3.1`). |
| **Cross-User RLS Isolation (`brew_entries`, `mock_orders`, `recommendations`)** | **PASS** | Verified via rolled-back Postgres isolation test (`User B` sees/updates/deletes `0` rows of `User A`) and anonymous `0`-row REST probes. |
| **Direct Client Writes (`mock_orders`, `ai_usage`, `waitlist`)** | **PASS** | `007_lock_direct_mutations.sql` applied & verified: direct `{authenticated}` write policies/privileges on `mock_orders` & `ai_usage` removed (`permission denied`), and direct `waitlist` inserts blocked (`401`/`42501`), while own-row `SELECT` remains intact. |
| **Rate & Quota Limits** | **PASS** | Verified at live DB/HTTP boundaries: `consume_ai_quota()` (`20/24h`), `check_barista_rate_limit()` (`20/60s`), `place_mock_order()` (`10/60m`, preserving idempotent retries), and `/api/waitlist` + `submit_waitlist_entry()` (`5/15m`, HTTP `429`). |
| **Trusted Single-Admin (`006_admin_trusted.sql`) & `/api/admin/*`** | **PASS (`anon` HTTP + `authenticated` RPC) / UNRESOLVED (live non-admin cookie HTTP `403`)** | Dropped `claim_admin_role`, `is_admin_slot_available`, and `admin_delete_self` (`404`); `anon` HTTP & RPCs denied (`401`/`42501`); normal `authenticated` RPCs denied (`Forbidden`); live HTTP `403` with a confirmed non-admin cookie awaits manual non-admin browser test. |
| **HTTP Security Headers, CSP, XSS & Sensitive Paths** | **PASS** | Strict CSP, HSTS, `X-Frame-Options: DENY`, `0` DOM XSS sinks, `/.env` / `/.env.local` / `/api/admin/self` return `404`; `/auth/callback` blocks `https://`, `//`, and `/\` open redirects. |
| **Post-`007` Live Chrome Production Check & Manual Red-Team** | **PASS** | Headless Chrome on `https://brewpath.vercel.app/` (`/`, `/explore` across `1440px`/`360px` in both themes + `/auth/callback` open-redirect probes) passed `0` console errors & `0` horizontal overflow; independent external manual red-team test blocked quantity abuse, code-gen, and `5–6` jailbreak strings with `0` rows in `public.ai_usage`. |
| **Supabase Auth Leaked Password Protection (`auth_leaked_password_protection`)** | **FREE-TIER LIMITATION (ACCEPTED)** | HaveIBeenPwned password checking requires Supabase Pro; mitigated by `>= 8` char minimum password rules and Supabase Auth rate limiting. |

## Capstone Roadmap

| Task | Scope | Status |
| ---- | ----- | ------ |
| **Task 1** | Multi-page App Router UX, Oat Milk / Dark Roast theme system, 3-volume 3D Coffee Book (`111` drinks + custom PNG illustrations & covers), tap-to-flip cards, and live `- qty +` cart steppers | **Done** |
| **Task 2** | Supabase SSR Auth + `/auth/callback`, `proxy.ts` protection, `waitlist`, real-time `/journal` (`brew_entries` + strict RLS), and idempotent server-priced `/order` & `/cart` via `place_mock_order` | **Done** |
| **Task 3** | Deterministic safety-first rules barista (`lib/barista-rules.ts`) + server-side `@google/genai` (`/api/barista`), atomic `consume_ai_quota`, `recommendations` persistence, CSP/headers & [Security Audit](docs/SECURITY_AUDIT.md) | **Done** |
| **Task 4** | Live Vercel deployment ([brewpath.vercel.app](https://brewpath.vercel.app/)), Supabase production redirect allowlist, Single-Admin `/admin` console & live QA verification | **Done** |


## Future Scope (Brewpath 2.0 Ecosystem Roadmap)

While **Brewpath v1.0** is a complete, production-deployed AI Barista and coffee discovery capstone featuring simulated café ordering, **Brewpath 2.0** outlines the planned full-stack multi-café commerce, kitchen operations, communications, and business intelligence roadmap. Everything in this section describes future architecture and is not yet implemented in v1.0.

### 1. System Architecture Flow (Brewpath 2.0 Vision)

```text
+-----------------------------------------------------------------------------------+
|                            CUSTOMER APPLICATION (Web / PWA)                       |
|   Onboarding & OTP Auth  |  Dynamic Menu & Badges  |  Verified Reviews  |  Cart   |
+-----------------------------------------+-----------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        BACKEND & DATABASE LAYER (Next.js + Postgres)              |
|      Multi-Role RBAC & RLS  |  Idempotent Order State Machine  |  Pricing Engine  |
+----+--------------------+--------------------+--------------------+---------------+
     |                    |                    |                    |
     v                    v                    v                    v
+--------------+  +----------------+  +------------------+  +-----------------------+
| KITCHEN OPS  |  | PAYMENT SVCS   |  | COMM ENGINE      |  | ADMIN CONSOLE         |
| Live Queue   |  | Razorpay       |  | Transactional    |  | Catalogue & Badges    |
| Prep ETAs    |  | HMAC Webhooks  |  | Email/SMS/WA     |  | Staff & Multi-Branch  |
| Delay Alerts |  | Counter Cash   |  | Opt-In Campaigns |  | CRM & Mutation Audits |
+------+-------+  +--------+-------+  +--------+---------+  +-----------+-----------+
       |                   |                   |                        |
       +-------------------+-------------------+------------------------+
                                               |
                                               v
+-----------------------------------------------------------------------------------+
|                     AUTOMATED ETL & ANALYTICS WAREHOUSE                           |
|       Scheduled Extract, Clean & Deduplicate -> Star-Schema Marts -> Power BI     |
+-----------------------------------------------------------------------------------+
```

### 2. Planned Functional Domains (10 Core Modules)

| # | Module | Planned Scope & Capabilities |
| - | ------ | ---------------------------- |
| 1 | **Customer Auth & Multi-Café Onboarding** | Email and phone OTP verification, guided first-login onboarding, branch or canteen selection, self-service password recovery, active session management, and multi-role RBAC. |
| 2 | **Dynamic Catalogue & Automated Merchandising Badges** | Admin CRUD for drinks, categories, and per-branch pricing; real-time stock availability toggles; seasonal menus; and rule-based badges (`New Arrival` by publication window, `Bestseller` by rolling sales volume, `Top Rated` above a minimum review threshold). |
| 3 | **Verified-Purchase Reviews & Ratings** | 5-star ratings, aggregated drink averages, written reviews restricted strictly to verified delivered order items, edit and moderation controls, and automatic rating recalculation. |
| 4 | **Real Payments & Order Lifecycle** | Razorpay checkout with server-side HMAC webhook verification, cash-at-counter workflow separating order placement from payment collection, counter audio alerts, digital receipts, refund/cancellation handling, and payment reconciliation. |
| 5 | **Canteen / Kitchen Operations Dashboard** | Dedicated staff queue to accept or reject incoming orders, live prep ETA controls, and real-time status progression (`Order Received` -> `Confirmed` -> `Preparing` -> `Delayed` -> `Ready` -> `Completed` / `Cancelled`) synced directly to customers alongside delay alerts. |
| 6 | **Transactional & Consent-Based Communications** | Automated Email, SMS, and WhatsApp order/pickup notifications separated cleanly from opt-in promotional campaigns, discount announcements, granular unsubscribe controls, and auditable communication history logs. |
| 7 | **Promotions, Coupons & Loyalty Rewards** | Configurable discount and coupon code engine, branch/category eligibility checks, usage limits, and customer loyalty reward point accrual and redemption at checkout. |
| 8 | **Expanded Admin, Staff, Inventory & Multi-Branch Operations** | Dedicated Kitchen Staff, Branch Manager, and Super Admin roles; multi-branch café configuration; ingredient-level inventory tracking with low-stock alerts; and immutable mutation audit trails across administrative actions. |
| 9 | **Automated ETL & Power BI Business Intelligence** | Scheduled extraction, cleaning, deduplication, and star-schema loading of raw transactional tables into an analytics warehouse feeding Power BI dashboards covering revenue, drink profitability, category mix, peak hours, prep delays, refund rates, and 30-day retention. |
| 10 | **Continuous Security, Privacy & Observability** | Cookie consent management, privacy and data-retention policies, automated backup and recovery drills, uptime and payment-failure alerting, and ongoing automated plus external penetration testing. |

### 3. 8-Phase Implementation Roadmap

| Phase | Milestone | Primary Deliverables |
| ----- | --------- | -------------------- |
| **Phase 1** | Auth, OTP & User Management | Phone/Email OTP verification, first-login onboarding, branch preference binding, password recovery, session revocation, and multi-role RBAC schema. |
| **Phase 2** | Dynamic Catalogue & Merchandising Rules | Database-backed catalogue/branch pricing CRUD, stock toggles, seasonal schedules, and scheduled `New Arrival`, `Bestseller`, and `Top Rated` badge computation. |
| **Phase 3** | Real Payments & Order Reconciliation | Razorpay order creation, server-side HMAC webhook handler, cash-at-counter state separation, digital receipts, and refund/reconciliation ledgers. |
| **Phase 4** | Kitchen Ops & Live Order Tracking | Staff order acceptance/rejection console, counter audio notifications, live prep ETA updates, status state machine, and Supabase Realtime customer sync. |
| **Phase 5** | Verified Reviews & Communications | Post-delivery verified-purchase review gating, moderation tools, transactional Email/SMS/WhatsApp triggers, and consent-managed promotional messaging. |
| **Phase 6** | Promotions & Loyalty Rewards Engine | Server-validated coupon codes, rule-based promotional discounts, and points ledger for earning and redeeming loyalty rewards. |
| **Phase 7** | Automated ETL & Power BI Analytics | Scheduled incremental ETL pipelines, cleansed star-schema fact/dimension tables, and Power BI KPI dashboards (revenue, margin, delays, refunds, retention). |
| **Phase 8** | Inventory, Multi-Branch & Advanced Operations | Multi-branch tenant isolation, ingredient depletion & low-stock alerts, full admin mutation audit logs, backup drills, and continuous security/pen-test monitoring. |
