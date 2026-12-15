# Brewpath — Coffee Discovery & AI Barista

An interactive digital coffeehouse built for everyday coffee drinkers who usually order the same latte or cappuccino and want to discover espresso, filter, cold-extracted, and spirited coffee classics by mood, ingredients, and flavor—without feeling lost.

## Features Built (Task 1 + Full Catalog & Interactive UX)

- **`/` — Storytelling Landing, Scroll Motion & Auth Gateway:**
  - Editorial hero with custom SVG/CSS steaming espresso cup illustration, 3-card problem breakdown, 3-step *How It Works* rail, static *AI Barista* diagnostic preview (`Preview: coming soon`), and a liquid-glass Sign In / Create Account card with Zod validation and one-click **Quick Demo Enter** (`brewpath_user` in `localStorage`) routing to `/explore`.
  - Modular scroll-linked animations (`CoffeeZigzagStream` espresso/caramel S-curve SVG pour trail + `CoffeeScrollClock` iced-latte rotating dial) respecting `prefers-reduced-motion`.
- **Auth-Aware Centered Masthead & Left `SidebarDrawer`:**
  - **Signed-out:** Minimalist centered Fraunces `Brewpath` wordmark with the `SunToggle` theme switch on the right.
  - **Signed-in:** Reveals the left 3-line menu trigger (`SidebarDrawer` with user profile, `/`, `/explore`, `/cart` badge, `/order`, `/account`, `/orders`, and `Sign Out`), a compact search bar beside the live Cart icon button, and `SunToggle`.
- **`/explore` — 3-Volume Interactive Coffee Book (111 Drinks):**
  - Organized into three physical hardcover volumes (**Volume I · Hot & Warm (48)**, **Volume II · Cold & Iced (29)**, **Volume III · Alcoholic · 18+ (34)**) featuring custom 3:4 watercolor-and-ink cover illustrations (`volume-hot.png`, `volume-cold.png`, `volume-alcoholic.png`) with a deliberate 3D hardcover close-and-open transition.
  - **111/111 Custom Transparent Drink Illustrations:** Centered editorial ink-and-watercolor drink artwork rendered via `<CoffeeVisual />` with `default-<category>.png` and inline SVG fallbacks.
  - **Tap-to-Flip Cards & Live Cart Stepper:** Tapping the centered drink illustration flips smoothly (`rotateY(180deg)`, `inert` / `aria-hidden` managed on hidden faces) to detailed tasting notes, 2×2 specs (`Ratio`, `Roast`, `Caffeine` & bitterness, `Origin`), itemized `ingredients`, highlighted `dietaryNotes` / allergen badges, and barista `customizable` options. Every card includes an in-place **`Add to Cart` $\leftrightarrow$ `[ − qty + ]`** stepper synced via `brewpath_cart` alongside **Order This Drink ->**.
- **`/cart`, `/order`, `/orders` & `/account`:**
  - **`/cart`:** Interactive barista queue with click-to-customize inline drawers (`Size`, `Milk` including `Soy`, `Sweetness`, `Temperature`, `Barista Note`), live steppers, itemized subtotal, and simulated checkout persisting to `brewpath_mock_orders`.
  - **`/order`:** Direct customization gateway reading `?drink=<slug>` with full 111-drink selector and simulated order receipt (`BP-XXXX`).
  - **`/orders` & `/account`:** Local order history with one-tap `Add to Cart` / `Reorder` and persisted café/allergen preferences (`brewpath_preferences`).
- **Dual Theme System & Liquid Glass:** `next-themes` (`Oat Milk / Daylight` and `Dark Roast Espresso / Night`), crossfading `SkyBackground`, animated `SunToggle`, and CSS custom property tokens in `app/globals.css`.

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, React `19.3.1`, TypeScript)
- **Styling:** Tailwind CSS v4 with CSS custom property tokens in `app/globals.css`
- **Typography:** `Fraunces` (headings) and `Plus Jakarta Sans` (body) via `next/font/google`
- **Theme, Animation, Validation, Icons:** `next-themes`, `motion`, `zod`, `lucide-react`
- **Asset Pipeline Tooling:** Python + `rembg` / `Pillow` (`scripts/remove-bg.py`) for batch grid slicing and background removal

## Folder Structure

```text
├── app/
│   ├── account/page.tsx         # /account profile & dietary preferences
│   ├── cart/page.tsx            # /cart click-to-customize cart & checkout
│   ├── explore/page.tsx         # /explore 3-volume Coffee Book workspace
│   ├── order/page.tsx           # /order single-drink customization gateway
│   ├── orders/page.tsx          # /orders mock order history & reorder
│   ├── globals.css              # Theme palettes, liquid glass, 3D book & stream tokens
│   ├── icon.svg                 # Coffee cup favicon
│   ├── layout.tsx               # Fonts, metadata, ThemeProvider, SkyBackground, Navbar
│   ├── opengraph-image.png      # Social preview card
│   └── page.tsx                 # / landing story, scroll motion & auth gateway
├── components/
│   ├── account/                 # AccountWorkspace
│   ├── cart/                    # CartWorkspace
│   ├── landing/                 # Navbar, SidebarDrawer, HeroSection, CoffeeCupIllustration, CoffeeZigzagStream, CoffeeScrollClock, ProblemSection, HowItWorksSection, AiBaristaTeaser, AuthGatewayCard, Footer
│   ├── menu/                    # CoffeeBook, CoffeeBookPageCard
│   ├── order/                   # OrderGateway
│   ├── orders/                  # OrdersWorkspace
│   ├── theme/                   # ThemeProvider, SkyBackground, SunToggle
│   └── ui/                      # GlassCard, Button, Chip, CoffeeVisual
├── data/
│   └── coffees.ts               # Enriched typed catalog of 111 drinks + ingredients, dietaryNotes & customizable options
├── docs/
│   ├── PROMPT.md                # System direction and complete part-by-part build log
│   └── screenshots/             # Light & dark theme captures
├── lib/
│   ├── auth.ts                  # Zod auth schemas & localStorage mock session helpers
│   ├── cart.ts                  # Reactive brewpath_cart store & unit pricing
│   ├── cn.ts                    # Class name utility
│   ├── coffee-images.ts         # Image availability set & category/SVG fallback chain
│   ├── orders.ts                # Mock pricing, customization options & brewpath_mock_orders helpers
│   ├── preferences.ts           # Reactive brewpath_preferences store
│   ├── search.ts                # Cross-route Navbar <-> CoffeeBook search query store
│   └── site.ts                  # Brand name & route constants
├── public/
│   └── images/
│       ├── coffees/             # 114 transparent PNGs (111 drinks + 3 category defaults)
│       └── covers/              # 3 vertical 3:4 hardcover watercolor illustrations
├── scripts/
│   └── remove-bg.py             # Batch rembg/Pillow background remover & --grid slicer
├── .env.example                 # Environment variable template (none needed for Task 1)
└── AGENTS.md                    # Project engineering & verification rules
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
| **Task 1** | Multi-page frontend flow (`/`, `/explore`, `/cart`, `/order`, `/orders`, `/account`), Oat Milk / Dark Roast theme system, 3-volume 3D hardcover Coffee Book (111 enriched drinks, custom PNG artwork & covers, tap-to-flip cards, live `- qty +` steppers), auth-aware Navbar & SidebarDrawer, mock auth & local cart/order stores | **Done** |
| **Task 2** | Supabase Auth & Postgres persistence (`waitlist`, `brew_entries` tasting journal, `orders`, `cart_items`), Row-Level Security (RLS) & Realtime sync | Planned |
| **Task 3** | Gemini API integration (`GEMINI_API_KEY`) for the live conversational AI Barista grounded in `COFFEES` with flavor/allergen filtering | Planned |
| **Task 4** | Production Vercel deployment, environment configuration, telemetry & BI discovery analytics | Planned |
