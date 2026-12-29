# Project Prompts

## System Prompt & Design Direction

**Product Concept:** Brewpath is an interactive digital coffeehouse built for everyday coffee drinkers who usually default to the same latte or cappuccino and want to explore new drinks by mood and taste without feeling lost in café jargon. Task 1 delivers a responsive landing experience, an interactive 18-drink Coffee Book, an AI Barista diagnostic preview, and a Tasting Club preview waitlist (before later tasks connect Supabase, the Gemini API, and Vercel deployment).

**Design Direction:** Warm, tactile, and editorial—pairing characterful serif headings (`Fraunces`) with clean body copy (`Plus Jakarta Sans`) across two CSS-variable palettes (**Oat Milk / Daylight** and **Dark Roast Espresso / Night**). Liquid-glass surfaces are reserved for a few focal elements (sticky navbar, hero vessel card, sample match, and Tasting Club frame) while editorial cards and 3D Coffee Book pages use solid surfaces for mobile smoothness, accessible contrast, keyboard navigation, and `prefers-reduced-motion` parity.

## Part 1

```text
ROLE
You are a senior front-end engineer and UI designer. Build this yourself end to end: run the commands, create the files, test in the browser, and fix errors before reporting back.

PROJECT
A Coffee Discovery and AI Barista web app: an interactive digital coffeehouse that helps people who know only a few coffees find a drink that suits their mood and taste. This is Task 1 of a 4-task capstone: a responsive, high-converting landing page with a dark/light toggle and a lead capture form. Later tasks add Supabase, the Gemini API and Vercel deployment. Do not build those now.

FIRST, SAVE THE RULES
Create AGENTS.md in the project root with these rules, and follow them in every task:
- Next.js (latest stable), App Router, TypeScript, Tailwind CSS v4.
- Mobile first. Must work from 360px to 1440px with no horizontal scroll.
- Server components by default; client components only where interaction needs them.
- Colors come only from CSS variables in globals.css. No hard-coded hex in components.
- Accessible: semantic HTML, keyboard support, visible focus, readable contrast, respect prefers-reduced-motion.
- No placeholder lorem ipsum, fake testimonials, fake user counts or invented statistics.
- Keep components small. Do not add libraries beyond next-themes, motion, zod and lucide-react without asking.
- Never commit secrets or .env files.
- After each task: run lint and a production build, fix all errors, check it in the browser, then commit.

TASK
1. Scaffold the app at the root of this folder (the folder is Datheon_Vibe_Coding_Mastery_-_Capstone_Project). npm rejects capital letters in package names, so if scaffolding here fails, scaffold in a lowercase temporary subfolder, move the files up, delete the temporary folder, and set the package name to coffee-discovery.
2. Create folders: components/ui, components/theme, components/landing, components/menu, components/waitlist, data, lib, docs.
3. Define design tokens in globals.css for two palettes:
   - Light, "Oat Milk / Daylight": warm cream background, soft caramel accent, deep brown text.
   - Dark, "Dark Roast Espresso / Night": near-black brown background, amber accent, cream text.
   Use a class-based dark variant: @custom-variant dark (&:where(.dark, .dark *));
4. Pick a characterful serif for headings and a clean sans for body with next/font.
5. Build reusable GlassCard, Button and Chip components. Liquid glass: translucent fill, backdrop blur, thin specular border, soft shadow, with a solid fallback where blur is unsupported.
6. Create docs/PROMPT.md and paste this whole prompt into it under "Part 1".

DONE WHEN
The app runs, the build passes, and a temporary preview page shows all three components in both palettes (toggle the .dark class by hand for now). Then tell me the local URL and what you built.
```


## Part 2

```text
Read AGENTS.md first. Append this whole prompt to docs/PROMPT.md under "Part 2".

TASK: Theme system and navigation.

1. Set up next-themes (attribute="class", default = system) with no flash of the wrong theme and no hydration warnings.
2. Build SunToggle: a real button styled as a small sky. Switching to dark, the sun sets below a horizon and a moon with stars rises. Switching to light reverses it. About 600ms, animating only transform and opacity. Give it an aria-label that states the action.
3. Build SkyBackground: two full-screen fixed gradient layers (morning and night) that crossfade using opacity, behind all content, with pointer-events none. Do not try to transition the gradient itself.
4. With prefers-reduced-motion, switch instantly.
5. Build a sticky glass navbar: a text logo (working name "Brewpath", kept in one constant so I can rename it), links to How It Works, Coffee Book and Tasting Club, the toggle, and a mobile menu that closes on link tap and on Escape.
6. Delete the temporary preview page from Part 1.

DONE WHEN
The theme survives a refresh, the toggle works by keyboard, both themes are readable, the menu works at 360px, the console has no errors, and the build passes. Commit.
```


## Part 3

```text
Read AGENTS.md first. Append this whole prompt to docs/PROMPT.md under "Part 3".

TASK: Build the landing page content. The goal is to get visitors to explore the coffee book and join the Tasting Club.

AUDIENCE: people who usually order the same latte or cappuccino and want to try something new without feeling lost.

SECTIONS, in order:
1. Hero: a short, specific headline about finding your coffee by mood and taste; one supporting sentence; primary button "Join the Tasting Club" (scrolls to the form); secondary button "Flip through the Coffee Book". Add a coffee cup drawn with SVG/CSS with gentle steam. No stock photos or remote images.
2. The problem: three short cards (too many names, not knowing what is in them, not knowing what suits your mood).
3. How It Works: three steps (answer a few questions, get a match, save it to your journal).
4. AI Barista teaser: a static sample chat with three diagnostic questions and a sample recommendation card. Label it clearly "Preview: coming soon".
5. Placeholder anchors for Coffee Book and Tasting Club, to be built next.

DESIGN
Warm, tactile and editorial, not a generic SaaS template. Vary section layouts. Use blur on only a few elements so phones stay smooth. Add subtle reveal and hover micro-interactions; content must still show if animation does not run.

DONE WHEN
The page looks deliberate at 360, 768 and 1440px in both themes, both hero buttons scroll correctly without the sticky navbar covering headings, and the build passes. Commit.
```


## Part 4

```text
Read AGENTS.md first. Append this whole prompt to docs/PROMPT.md under "Part 4".

TASK: Build the Coffee Book section on the landing page.

DATA (data/coffees.ts, typed)
Fields: slug, name, category (hot | cold | alcoholic), description, flavorNotes, roast, ratio, origin, caffeine (none | low | medium | high), bitterness (1-5), allergens (dairy | egg | nuts).
Use exactly these 18 drinks:
- Hot: Espresso, Americano, Cortado, Flat White, Indian Filter Coffee (Kaapi), Vietnamese Egg Coffee
- Cold: Cold Brew, Iced Latte, Espresso Tonic, Vietnamese Iced Coffee, Affogato, Flash Brew
- Alcoholic: Irish Coffee, Espresso Martini, Carajillo, Caffè Corretto, White Russian, Coffee Negroni
Write accurate, concise entries. If an origin or ratio is disputed or unknown, say so or leave it out. List anything you are unsure about so I can check it.

BEHAVIOR
1. Three chapter tabs: Hot & Warm, Cold & Iced, Alcoholic (marked 18+ / legal drinking age).
2. Desktop: an open book, two-page spread. Mobile: one page at a time.
3. A 3D page turn with motion using rotateY. Each drink shows name and short description first; a "Details" button flips to flavor notes, roast, ratio, origin, caffeine, bitterness and allergens.
4. Previous/Next buttons, swipe, arrow keys while the book has focus, and a page counter.
5. A search box that jumps to a drink, with a friendly empty state.

TECHNICAL RULES
- Flipping faces need solid backgrounds, not backdrop blur, plus backface-visibility hidden including the -webkit- prefix.
- Render only the nearby pages.
- Hidden faces must not be focusable or read by screen readers.
- Rapid clicking must not break the page order.
- With reduced motion, use a simple fade.
- The structure must allow adding 100+ drinks later by editing only the data file.

DONE WHEN
All 18 drinks are reachable by button, swipe and keyboard, the flip has no flicker or mirrored text at 360px and desktop, and the build passes. Commit.
```


## Part 5

```text
Read AGENTS.md first. Append this whole prompt to docs/PROMPT.md under "Part 5".

TASK A: "Join the Tasting Club" form
- Fields: name, email, favorite coffee mood (chips: Bold, Creamy, Sweet, Surprise me), consent checkbox.
- Validate with zod on the client. Inline errors linked to fields, checked on blur and on submit; move focus to the first error.
- States: idle, submitting, success, error. Block double submits.
- Put submission in one function, lib/waitlist.ts, so Supabase can replace it later. For now it is a demo: simulate a short delay and do not store or send the data anywhere.
- The success message must be honest: say this is a preview and the signup is not saved yet. Add a small coffee-themed celebration that respects reduced motion.

TASK B: Footer and metadata
Add a simple footer, page title, description, social preview metadata and a coffee favicon.

TASK C: Documentation
- README.md: what the product is, Task 1 features, tech stack, folder structure, how to run, screenshots of both themes, and a table mapping all four tasks with only Task 1 marked done.
- .env.example with a comment that Task 1 needs no variables.
- Check docs/PROMPT.md holds all five prompts, and add a short opening system prompt section summarizing the product concept and design direction.

TASK D: Final QA
Test in the browser at 360, 768 and 1440px, in both themes, by keyboard only, and with reduced motion. Run Lighthouse if available and fix serious accessibility or performance problems. Run lint and a production build. Report what you tested, what you fixed and anything still broken.

TASK E: Git
Commit, then push to a public GitHub repository named Datheon_Vibe_Coding_Mastery_-_Capstone_Project. Confirm no secrets or node_modules are included. If sign-in is needed, stop and tell me exactly what to do.
```


## Part 6 — 3-Page Frontend Flow Refactor (`/`, `/explore`, `/order`)

```text
Refactor Task 1 into a 3-Page Frontend Flow (/, /explore, /order) — React / Next.js Only (No Backend Yet):
Read AGENTS.md, README.md, and docs/PROMPT.md to preserve our existing Next.js 16.5.1, Tailwind CSS v4, next-themes, SkyBackground, SunToggle, liquid-glass tokens, and data/coffees.ts Coffee Book components.

Re-architect the frontend into three separate routes while keeping the shared SkyBackground, SunToggle, and liquid-glass Navbar across all pages:

Page 1 — / (Landing, Product Story & Penetrable Sign-Up / Sign-In):
- Keep the Hero, Problems Detected & Solved, How the Website Works, and How the AI Barista Chatbot Works sections clearly laid out on this landing page.
- Replace the bottom waitlist form with a sleek liquid-glass Sign In / Sign Up gateway card (with tabs for Sign In and Create Account, name, email, password, and Zod validation).
- Since there is no backend yet, make it penetrable: submitting valid form inputs (or clicking a "Quick Demo Enter" link) saves a lightweight mock user object ({ name, email, signedIn: true }) in localStorage and navigates directly to /explore.

Page 2 — /explore (Main Coffee Discovery Workspace):
- Move the full interactive Coffee Book (CoffeeBook + 3D flip cards) onto /explore so it acts as the main product workspace.
- Add a clean top workspace bar showing the signed-in user's name (fallback "Guest Explorer"), quick navigation to /order, and a "Sign Out" button that clears localStorage and returns to /.
- Add an "Order This Drink" button on every coffee card (both front/back of the flip card) that navigates to /order?drink=<slug>.
- Keep the interactive AI Barista preview section on /explore so users can also click "Order Sample Match" to go to /order.

Page 3 — /order (Mock Order & Checkout Gateway):
- Build a dedicated order gateway page that reads ?drink=<slug> from the URL (defaulting to the first drink in COFFEES if none is passed, with a drink selector dropdown so any of the catalog drinks can be chosen).
- Include interactive customization chips (Size: Regular / Large, Milk: Whole / Oat / Almond / None, Sweetness: 0% / 50% / 100%, Temperature, and Barista Note) plus a mock order summary card with simulated price breakdown.
- Clicking "Place Mock Order" runs a brief 600ms processing state and transitions into a crisp Order Placed Confirmation Card displaying a generated Order ID (e.g., BP-8492), customized drink summary, estimated prep time, and actions to "Place Another Order" or "Back to Coffee Book (/explore)".
- Also save the completed mock order to a localStorage array (brewpath_mock_orders) so we can later inspect or sync it when we add the backend.

Navbar & Verification:
- Update Navbar.tsx links to point cleanly across the 3 pages (Overview /, Coffee Book /explore, Order Gateway /order) with active route highlighting, while keeping SunToggle intact.
- Archive this prompt in docs/PROMPT.md, run npm run lint and npm run build, verify all 3 routes at 360px and 1440px in both Oat Milk and Dark Roast themes with zero console errors, and commit/push to main.
```


## Part 7 — Full 111-Drink Coffee Taxonomy Expansion

```text
Expand data/coffees.ts with the Full ~111-Drink Coffee Taxonomy (Deduplicating Existing Entries):
Read AGENTS.md, data/coffees.ts, components/menu/CoffeeBook.tsx, and docs/PROMPT.md.

Your task is to populate COFFEES in data/coffees.ts with all drinks from the complete 3-chapter catalog below while skipping any drink already present in data/coffees.ts (match by slug or normalized name so there are zero duplicate entries or duplicate slugs).

Strict Rules for Every Added Entry:
- Exact Schema & Fields: Match the existing CoffeeEntry TypeScript interface in data/coffees.ts (slug, name, category, chapter / sub-category, temperature, description, bitterness 1–5, body, caffeine, milk, allergens, ratio, roast, origin).
- Allergen Safety: Accurately tag allergens ("dairy", "egg", "nuts") for every drink—specifically flagging "egg" on egg-based drinks (Cà Phê Trứng / Vietnamese Egg Coffee, Kaisermelange) and "nuts" on nut-liqueur or almond-syrup drinks (Amaretto Coffee, Nutty Irishman / Frangelico).
- Trademark Hygiene: List the blended ice entry as Ice-Blended Coffee (not "Frappuccino") so no trademarked brand name appears as the primary drink title.
- Verify Coffee Book & Build: Confirm that CoffeeBook dynamically computes chapter counts, pagination spreads, sub-category filters, and live search jump pills across the full ~111 entries without performance lag or layout overflow.
- Archive & Commit: Append this prompt to docs/PROMPT.md, run npm run lint and npm run build (must exit 0), verify in headless Chrome at 360px and 1440px, and commit/push to main.
```


## Part 8 — Batch 1 Editorial Coffee Illustrations & `<CoffeeVisual />`

```text
Generated 6 editorial watercolor-and-ink illustrations (default-hot, default-cold, default-alcoholic, cortado, vietnamese-egg-coffee, affogato), processed to transparent PNGs in public/images/coffees/ via rembg, and wired <CoffeeVisual /> across /, /explore, and /order with fallback chain: /images/coffees/<slug>.png -> /images/coffees/default-<category>.png -> CoffeeCupIllustration SVG.
```


## Part 9 — Batch 1 of 3: 36 Unique Hot & Warm Coffee Illustrations

```text
Batch 1 of 3 — Generate & Slice 36 Unique Hot & Warm Coffee Illustrations:
Read data/coffees.ts and check public/images/coffees/ so you match the exact slug names in COFFEES (skipping any slug that already has a custom PNG in public/images/coffees/, excluding default-*).

Call image-generator in parallel for three 4×3 grid sheets (sheet-1.png, sheet-2.png, sheet-3.png saved in raw-coffee-images/), then slice each one with python scripts/remove-bg.py --grid 4x3 --names <exact-12-slugs> into transparent PNGs inside public/images/coffees/.

Sheets:
- Sheet 1 (Pure Black Extractions): espresso, doppio, ristretto, lungo, americano, long-black, filter-drip-coffee, pour-over, french-press, moka-pot-coffee, aeropress, siphon-coffee
- Sheet 2 (Black Variations & Milk/Foam Espresso Drinks): red-eye, espresso-romano, canadiano, espresso-macchiato, piccolo-latte, flat-white, cappuccino, wet-dry-cappuccino, caffe-latte, latte-macchiato, gibraltar, breve
- Sheet 3 (Sweet, Layered & Regional Hot Coffees): caffe-mocha, white-mocha, espresso-con-panna, vienna-coffee, marocchino, bicerin, dirty-chai, turkish-coffee, arabic-qahwa, indian-filter-coffee, cafe-au-lait, cafe-con-leche
```


## Part 10 — Batch 2 of 3: 38 Remaining Hot & Cold Illustrations (including `kopi-alpukat`)

```text
Batch 2 of 3 — Generate & Slice 36 Remaining Hot + Cold & Iced Coffee Illustrations:
Call image-generator in parallel for three 4×3 grid sheets (sheet-4.png, sheet-5.png, sheet-6.png in raw-coffee-images/) using the exact same locked editorial guidebook style, then run python scripts/remove-bg.py --grid 4x3 --names <exact-12-slugs> on each sheet into public/images/coffees/.

Sheets & Individual Drinks:
- Sheet 4 (Remaining Regional Hot + Chilled Black Coffees): cafe-bombon, ca-phe-sua-nong, kopi-tubruk, kopi-tarik, kopi-gu-you, cafe-de-olla, cafe-touba, kaffeost, yazdi-coffee, double-double, iced-coffee, iced-americano
- Sheet 5 (Cold Extractions & Iced Milk Coffees): iced-long-black, cold-brew, kyoto-style-cold-brew, nitro-cold-brew, flash-brew, espresso-tonic, mazagran, iced-romano, iced-latte, iced-cappuccino, iced-flat-white, iced-macchiato
- Sheet 6 (Specialty Iced, Shaken & Blended Cold Coffees): iced-mocha, cold-brew-latte, vietnamese-iced-coffee, spanish-iced-latte, dalgona-coffee, coffee-milk, greek-frappe, freddo-espresso, freddo-cappuccino, caffe-shakerato, ice-blended-coffee, eiskaffee
- Individual Cold Drinks: coffee-smoothie, kopi-alpukat
```


## Part 11 — Batch 3 of 3: 34 Alcoholic Illustrations & Full 111/111 Catalog Audit

```text
Batch 3 of 3 — Generate & Slice All 34 Unique Alcoholic Coffee Illustrations:
Read data/coffees.ts to match the exact slug names for all 34 entries in category: "alcoholic".

Call image-generator in parallel for three 4×3 grid sheets (sheet-7.png, sheet-8.png, sheet-9.png in raw-coffee-images/) using the exact same locked editorial guidebook style (hand-drawn fine dark-sepia ink outlines, warm gouache and watercolor shading, pure flat solid white background #FFFFFF, STRICTLY NO TEXT, NO LABELS, NO BORDERS), then run python scripts/remove-bg.py --grid 4x3 --names <exact-slugs> into public/images/coffees/.

Sheets:
- Sheet 7 (First 12 Hot Alcoholic Coffees): irish-coffee, caffe-corretto, carajillo, barraquito, pharisaer, rudesheimer-kaffee, kaisermelange, fiaker, cafe-maria-theresia, spanish-coffee-flamed, mexican-coffee, kentucky-coffee
- Sheet 8 (Remaining 9 Hot + First 3 Cold Alcoholic Coffees): highland-gaelic-coffee, cafe-royale, cafe-brulot, kafi-luz, amaretto-coffee, baileys-coffee, nutty-irishman, keoke-coffee, cafe-com-cheirinho, espresso-martini, black-russian, white-russian
- Sheet 9 (Final 10 Cold & Shaken Alcoholic Coffees, Cells 1–10; Cells 11–12 blank white #FFFFFF): cold-brew-old-fashioned, iced-carajillo, revolver, mudslide, bushwacker, espresso-margarita, coffee-negroni, b-52, mind-eraser, sicilian

Final Catalog Audit & Verification:
Compare every slug in data/coffees.ts against public/images/coffees/*.png to confirm 100% of all 111 drinks have their own unique transparent PNG, verify /explore and /order load cleanly at 360px and 1440px with zero console errors or broken images, archive all three batch prompts in docs/PROMPT.md, and commit/push to main.
```


## Part 12 — CoffeeBookPageCard Centered Visual Card Layout Redesign

```text
Redesign CoffeeBookPageCard Front Layout Across All Coffee Book Pages (Reference Annotated Screenshot Attached):
Apply vertical hierarchy globally to every coffee card in CoffeeBookPageCard.tsx:
1. Top Meta Bar: PAGE XX on the left, category / 18+ badge on the right.
2. Title Block (Top-Left, Full Width): Sub-category eyebrow + bold drink name (Fraunces heading) directly under PAGE XX.
3. Hero Visual Stage (Centered, Larger): Enlarged transparent drink illustration (<CoffeeVisual size="book" />) centered horizontally (~148px mobile / ~176px desktop) with balanced vertical padding.
4. Description Block (Below Image): Concise 2–3 line description cleanly spaced beneath the image.
5. Footer Meta & Actions (Bottom): Flavor/serve tags line + Details flip button on the left and Order This Drink -> button on the right, aligned cleanly across left and right pages on desktop two-page spreads.

Verify zero horizontal overflow and clean spacing across 360px mobile and 1440px desktop in both Oat Milk / Daylight and Dark Roast Espresso / Night themes, confirm Details flip preserves inert and aria-hidden, run npm run lint and npm run build, verify in headless Chrome, and commit/push to main.
```


## Part 13 — Tap-to-Flip Coffee Cards & Add to Cart Bar

```text
Update CoffeeBookPageCard Interaction: Tap-to-Flip Card & Replace Details/Overview with Add to Cart + Order This Drink:
1. Remove Details and Overview flip buttons from front and back faces.
2. Front Face: Make the centered <CoffeeVisual /> stage interactive (<button> trigger with aria-label="Flip card to view details for <Drink Name>") so clicking/tapping the illustration flips the card (rotateY(180deg)).
3. Back Face: Allow clicking/tapping the interactive header strip or card body outside of action buttons (aria-label="Flip card back to overview for <Drink Name>") to flip smoothly back to the front, preserving inert, aria-hidden, keyboard activation (Enter/Space), and focus handoff.
4. Bottom Action Bar: Left button is Add to Cart (secondary/glass Button calling e.stopPropagation(), persisting { slug, name, category, temperature, quantity } in localStorage key brewpath_cart with "Added ✓" feedback for ~1.2s); right button is Order This Drink -> linking to /order?drink=<slug> with e.stopPropagation().
5. Verify in headless Chrome across 360px and 1440px in both themes, run npm run lint and npm run build, and commit/push to main.
```


## Part 14 — Enriched CoffeeEntry Schema, Detailed Back-Face Card UI & Hot Drinks Data (1 of 3)

```text
Upgrade CoffeeEntry Schema, Back-Face Card UI & Enrich All ~111 Drinks (Part 1 of 3: UI + Hot & Warm Coffees):
Part A — Update data/coffees.ts & CoffeeBookPageCard.tsx:
1. Extend CoffeeEntry with detailedDescription, ingredients, dietaryNotes, and customizable.
2. Redesign the back face of CoffeeBookPageCard.tsx (retaining tap-to-flip back, inert/aria-hidden, solid opaque surface with backdropFilter: "none", and bottom Add to Cart + Order This Drink buttons) into:
   - Header: Drink Name + subtle "Tap header to flip back" cue.
   - Tasting & Prep Overview: detailedDescription.
   - Specs & Ratio Pill Grid (2x2): Ratio, Roast, Caffeine, Origin.
   - Ingredients & Allergens: clean pill list + highlighted Allergens / Dietary badge (dietaryNotes).
   - Customizable Options row.
Part B — Update all 48 Hot & Warm coffees in data/coffees.ts with exact detailedDescription, ingredients, dietaryNotes, and customizable data.
```


## Part 15 — Enriched Cold & Iced Coffees Data (2 of 3)

```text
Master Prompt (Part 2 of 3 — Update All 29 Cold & Iced Coffees in data/coffees.ts):
Updated all 29 entries in category: "cold" (iced-coffee through coffee-smoothie) inside data/coffees.ts with exact detailedDescription, ingredients, dietaryNotes, and customizable fields while preserving all existing slugs and image paths.
```


## Part 16 — Enriched Alcoholic Coffees Data (3 of 3) & Complete 111/111 Schema Validation

```text
Master Prompt (Part 3 of 3 — Update All 34 Alcoholic Coffees & Final QA):
Updated all 34 entries in category: "alcoholic" (irish-coffee through sicilian) inside data/coffees.ts with exact detailedDescription, ingredients, dietaryNotes (surfacing Alcohol · 18+ alongside Dairy, Egg, or Tree Nuts where applicable), and customizable arrays. Made all four enriched fields required on CoffeeEntry in data/coffees.ts, verified 111/111 catalog completion, tested across Hot & Warm, Cold & Iced, and Alcoholic at 360px and 1440px in both Oat Milk and Dark Roast themes, ran npm run lint and npm run build, and committed/pushed to main.
```


## Part 17 — 3D Volume Hardcover Close & Open Book Transition

```text
Upgrade Chapter Switching into a 3D "Close Book & Open New Volume" Animation (CoffeeBook.tsx):
1. Preserve both existing internal animations:
   - Previous / Next / swipe / Left-Right arrows keep the page-flip transition.
   - Tapping a drink illustration keeps the 180deg front/back card-flip animation.
2. When switching between Hot & Warm (Volume I), Cold & Iced (Volume II), and Alcoholic 18+ (Volume III) tabs (or jumping across categories via search):
   - Exiting volume folds shut toward the spine and scales slightly down (~280ms).
   - Entering volume appears with its category-tinted linen/leather Volume Hardcover (displaying Volume number & title, subtitle, drink count, and 18+ badge where applicable) and swings open from the left spine (transformOrigin: "left center", rotateY: 0 -> -112deg) to reveal Pages 1–2 (~680ms total).
3. Support rapid tab switching without stuck overlays or frozen inert states, zero horizontal scroll at 360px mobile and 1440px desktop, instant/crossfade motion under prefers-reduced-motion, and aria-live="polite" volume announcements.
```


## Part 18 — Centered Editorial Navbar, Left User Sidebar, Live Card Stepper & `/cart`, `/account`, `/orders` Pages

```text
Major UI & Cart Upgrade — Classic Centered Navbar, Left User Sidebar, Live Quantity Stepper (- qty +), and Interactive /cart Page:
1. Top Navigation Bar (components/landing/Navbar.tsx):
   - Removed inline center links for a symmetric 3-column masthead: Left Hamburger button (with live cart count badge), Center classic Fraunces serif "Brewpath" wordmark, Right Cart icon link + SunToggle.
2. Left Slide-Out User Sidebar (components/landing/SidebarDrawer.tsx):
   - Liquid-glass slide-out drawer with Escape close, backdrop click close, focus trap/restore, and motion slide honoring useReducedMotion().
   - Displays User Profile Header (brewpath_user / brewpath_mock_user, fallback "Guest Explorer"), primary links (Overview /, Coffee Book /explore, My Cart /cart with live count pill, Order Gateway /order), account links (My Account /account, My Orders /orders), and Sign Out button.
3. Live Quantity Stepper on Every Coffee Card (lib/cart.ts + CoffeeBookPageCard.tsx):
   - Shared useSyncExternalStore reactive cart store backed by localStorage key brewpath_cart and custom event "brewpath-cart-updated".
   - Clicking Add to Cart transforms into an in-place [ - <qty> + ] stepper calling e.stopPropagation() so cards never accidentally flip; decrementing to 0 reverts cleanly to Add to Cart.
4. Dedicated /cart, /account, and /orders Pages:
   - /cart renders all items with click-to-customize inline accordion (Size, Milk, Sweetness, Temperature, Barista Note), live stepper, remove button, itemized mock subtotal, and "Proceed to Checkout / Place Order" transferring items into brewpath_mock_orders.
   - /account shows user details + saved café preferences (brewpath_preferences).
   - /orders shows mock order history with "Add to Cart" and "Reorder" actions.
```


## Part 19 — Auth-Aware Navbar Search, /explore Streamlining & Landing Page Scroll Animations

```text
UI Cleanup, Auth-Aware Navbar Search & Experimental Landing Page Scroll Animations:
1. Auth-Aware Navbar (components/landing/Navbar.tsx + lib/search.ts):
   - Signed-out state (!user?.signedIn): hides left Menu button, Cart button, and Navbar search input cleanly; keeps centered Fraunces "Brewpath" wordmark and right SunToggle.
   - Signed-in state (user?.signedIn): reveals left Menu button, centered "Brewpath", and right controls [Compact Search Bar (responsive toggle icon on < md), Cart icon button with badge, SunToggle]. Typing filters /explore live or navigates smoothly to /explore?q=<query>.
2. Streamlined /explore (app/explore/page.tsx + components/menu/CoffeeBook.tsx):
   - Removed the redundant ExploreWorkspaceBar beneath Navbar and removed the duplicate CoffeeBook header search box.
3. Modular Landing Page Scroll Animations (mounted only in app/page.tsx):
   - CoffeeZigzagStream.tsx: scroll-linked roasted espresso/caramel S-curve SVG pour trail & splash droplets using CSS tokens in app/globals.css behind content.
   - CoffeeScrollClock.tsx: fixed liquid-glass circular scroll dial with rotating minimalist iced-latte & tilted straw clock hand and coffee-bean pivot.
   - Both respect useReducedMotion().
```


## Part 20 — Volume I Hardcover Artwork (`Hot & Warm Coffees`)

```text
Generate & Wire Hardcover Art for Volume I (Hot & Warm Coffees):
Generated vertical 3:4 watercolor and sepia-ink cover illustration (vintage 3-book stack topped with a steaming espresso cup, saucer, beans, and cinnamon stick in lower right with warm watercolor blooms in upper-left negative space), saved to public/images/covers/volume-hot.png, and wired into CoffeeBook.tsx Volume I hardcover with theme-aware contrast scrims in app/globals.css.
```


## Part 21 — Volume II & Volume III Hardcover Art + Deliberate 3D Opening Cadence

```text
Generate Hardcover Artwork for Volume II & Volume III + Adjust 3D Book Opening Speed:
1. Generated vertical 3:4 watercolor-and-ink covers for Volume II (public/images/covers/volume-cold.png: ribbed marbled iced cold brew + citrus wheel atop warm-gray/driftwood books) and Volume III (public/images/covers/volume-alcoholic.png: stemmed Espresso Martini + 3 coffee beans + orange peel twist atop burgundy-mahogany books).
2. Wired all three cover images (volume-hot.png, volume-cold.png, volume-alcoholic.png) into VOLUME_META in CoffeeBook.tsx with per-volume desktop focal framing and Oat Milk / Dark Roast contrast scrims.
3. Tuned the chapter volume switch cadence (~0.44s close transition, ~0.15s held cover hesitation, ~0.86s cover open swing with cubic-bezier(0.25, 1, 0.5, 1)) while preserving snappy internal page turns and card flips.
```


## Part 22 — Local-Only Master Context Handoff & Public README Update

```text
Two Deliverables — Local-Only Master Context Handoff File (Git-Ignored) + Full Public README.md Update:
1. Added /.local-workflow/ to .gitignore and created .local-workflow/MASTER_CONTEXT.md as a standalone local-only AI Handoff & Master Context Prompt summarizing architecture, dual themes, all 6 active routes, interactive 3-volume Coffee Book mechanics, 111-drink enriched schema + 114 PNGs + 3 watercolor covers, localStorage stores, git HEAD state, and Tasks 2–4 roadmap.
2. Updated public README.md with current features, complete folder tree, updated 4-task capstone roadmap table, and theme screenshots.
3. Verified via git check-ignore -v .local-workflow/MASTER_CONTEXT.md, npm run lint, and npm run build before committing and pushing only public files (.gitignore, README.md, docs/PROMPT.md) to origin/main.
```


## Part 23 — Task 2 Setup: Environment Config, Production SQL Schema (`001_init.sql`) & Supabase Link

```text
Task 2 Setup — Configure .env.local, Create Database Schema (001_init.sql), and Link Supabase:
1. Configured git-ignored .env.local and updated .env.example with placeholder keys (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, GEMINI_API_KEY, GEMINI_MODEL).
2. Updated AGENTS.md to allow @supabase/supabase-js, @supabase/ssr, and @google/genai and strictly forbid using or referencing a Supabase service_role key anywhere.
3. Initialized Supabase CLI and created supabase/migrations/001_init.sql with all 5 tables (waitlist, brew_entries with supabase_realtime, recommendations, mock_orders, ai_usage), strict RLS policies, mock_orders_export view (security_invoker = true), and SECURITY DEFINER RPCs (place_mock_order with 111-slug validation, server-side pricing & idempotency; consume_ai_quota with atomic 24h rolling 20-request cap).
```



## Part 24 — Task 2 Prompt 2: Real Supabase SSR Auth (`@supabase/ssr`) & Waitlist Persistence

```text
Prompt 2 — Wire Real Supabase SSR Auth (@supabase/ssr) & Waitlist Persistence:
Read AGENTS.md, supabase/migrations/001_init.sql, app/page.tsx, components/landing/Navbar.tsx, components/landing/SidebarDrawer.tsx, app/account/page.tsx, and docs/PROMPT.md. (If docs/SECURITY.md exists, read it first and enforce every rule strictly.)

Replace the temporary localStorage mock authentication across the app with real Supabase Email + Password Auth:

1. Install & Configure @supabase/supabase-js and @supabase/ssr:
- Installed @supabase/supabase-js and @supabase/ssr.
- Created lib/supabase/client.ts (createBrowserClient using NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).
- Created lib/supabase/server.ts (createServerClient using Next.js 16 await cookies()).
- Created lib/supabase/proxy.ts and root proxy.ts (Next.js 16 proxy pattern) refreshing auth tokens safely via supabase.auth.getClaims() and redirecting unauthenticated visitors away from /journal, /account, and /orders back to /.

2. Upgrade Landing Page Auth Gateway (AuthGatewayCard on /) & Email Callback:
- Connected Sign In and Create Account forms to supabase.auth.signInWithPassword and supabase.auth.signUp (passing emailRedirectTo: ${window.location.origin}/auth/callback and enforcing minimum 8-character passwords).
- Created app/auth/callback/route.ts to exchange the email confirmation code via supabase.auth.exchangeCodeForSession(code) and redirect cleanly to /explore (or /?authError=confirmation_failed#auth-gateway if exchange fails).
- Shows an email-verification confirmation panel when sign-up requires email confirmation, routes directly to /explore when a session is returned immediately, and removes all localStorage/demo auth bypasses.

3. Sync Navbar, SidebarDrawer, /account, and Waitlist:
- Replaced mock auth hook with useSupabaseUser() and signOutUser() backed by supabase.auth.getUser() + onAuthStateChange + supabase.auth.signOut().
- Signed-out Navbar keeps the left menu button, live search bar, and Cart icon hidden; signed-in displays real user name/email in SidebarDrawer and /account, with Sign Out awaiting supabase.auth.signOut() and redirecting to /.
- Added lib/waitlist.ts inserting directly into supabase.from('waitlist').insert(...) without .select() and handling Postgres unique violation 23505 as "You're already on the list!".
```



## Part 25 — Task 2 Prompt 3: Real-Time Personal Brew Journal (`/journal`) with Strict User Isolation

```text
Prompt 3 — Build Real-Time Personal Brew Journal (/journal) with Strict User Isolation:
1. Created /journal (app/journal/page.tsx with Suspense-wrapped server session guard + components/journal/BrewJournalWorkspace.tsx) backed by Supabase brew_entries and strict per-user RLS + client session guard.
2. Implemented full Create, Read, Update, and Delete on brew_entries via lib/journal.ts and BrewJournalWorkspace.tsx:
   - Create: Searchable/grouped COFFEES selector with live <CoffeeVisual/> preview, accessible 1–5 star rating picker, and tasting notes inserting { drink_slug, drink_name, rating, notes }.
   - Read & Realtime Sync: Fetches signed-in user entries ordered by created_at desc and subscribes to supabase_realtime postgres_changes (INSERT, UPDATE, DELETE) filtered by user_id, deduplicating rows by id via mergeUniqueBrewEntry().
   - Update & Delete: Inline rating/notes editing and entry deletion with immediate React state and Postgres updates.
3. Added a "Save to Journal" shortcut button on the back face of CoffeeBookPageCard.tsx (with e.stopPropagation() so cards never flip, inserting a 5-star bookmark or prompting sign-in when logged out) and added Brew Journal (/journal) to SidebarDrawer.tsx.
```



## Part 26 — Task 2 Prompt 4: Server-Validated Idempotent Mock Orders (`/order`, `/cart`, `/orders`)

```text
Prompt 4 — Server-Validated Idempotent Mock Orders (/order, /cart, and /orders):
1. Created and applied supabase/migrations/003_order_pricing.sql via Supabase MCP to harden place_mock_order():
   - Enforces auth.uid() is not null (with execute revoked from public/anon) and idempotency via (user_id, idempotency_key).
   - Rejects empty arrays, >50 line items, malformed non-object items, non-integer/<=0/>50 quantities, and invalid size/milk/sweetness/temperature values.
   - Computes unitPrice, lineTotal, and total_amount strictly in Postgres across all 111 catalog slugs, completely ignoring client-supplied prices.
2. Upgraded lib/orders.ts and lib/cart.ts, and wired OrderGateway (/order) and CartWorkspace (/cart) to supabase.rpc("place_mock_order", { p_idempotency_key, p_items }):
   - Generates a fresh crypto.randomUUID() idempotency key on mount, rotates it on selection/cart changes or order completion, and disables the submit button while placing to block double-clicks.
   - Preserves brewpath_cart in localStorage for signed-out guests and prompts them to sign in at /#auth-gateway; clears cart upon signed-in checkout and displays server-returned order_code and total_amount with a direct link to /orders.
3. Upgraded app/orders/page.tsx (with Suspense server auth check) and OrdersWorkspace.tsx to query supabase.from("mock_orders").select("id, order_code, items, total_amount, status, created_at").order("created_at", { ascending: false }), rendering each order's code, status, timestamp, itemized customizations, server total, and a Reorder button that restores items into brewpath_cart and navigates to /cart.
```



## Part 27 — Task 2 Prompt 5: Deterministic Rules-Based AI Barista (`/api/barista` + `AiBaristaCard`)

```text
Prompt 5 — Build Deterministic Rules-Based AI Barista (lib/barista-rules.ts + Interactive UI on /explore):
1. Created lib/barista-rules.ts with strict BaristaPreferences types, Zod schema (sanitizing control characters and clamping notes to 300 chars), and recommendWithRules():
   - Non-negotiable Alcohol Opt-In Gate: excludes 100% of category === "alcoholic" drinks unless both includeAlcohol === true AND confirmedLegalAge === true.
   - Non-negotiable Allergen Exclusion: inspects structured allergens, dietaryNotes, ingredients, and milk so Dairy-Free, Egg-Free, Nut-Free, and Soy-Free exclude any drink that contains or may contain that allergen.
   - Deterministic Scoring & Safe Fallback: ranks safe candidates by temperature, caffeine level, mood keyword profile, and taste notes, relaxing mood/temperature preference only if needed and never relaxing safety gates.
2. Created app/api/barista/route.ts validating JSON with Zod, calling recommendWithRules(), and persisting recommendations with source: "rules" when authenticated via lib/supabase/server.ts.
3. Built components/menu/AiBaristaCard.tsx on app/explore/page.tsx with mood pills, temperature/caffeine toggles, Dairy/Egg/Nut/Soy exclusion chips, explicit 18+ alcohol opt-in + confirmation checkbox, 300-char taste note field, <CoffeeVisual/> result card, "Order This Match", "Add to Cart", "Save to Journal", and 2 safe runner-up pills.
```



## Part 28 — Task 2 Prompt 6: Server-Side Gemini AI Barista (`@google/genai`), Atomic Quota & Safe Fallback

```text
Prompt 6 — Upgrade /api/barista with Server-Side Gemini (@google/genai), Daily Quota & Safe Fallback:
1. Installed @google/genai and configured server-only GEMINI_API_KEY and GEMINI_MODEL ("gemini-2.5-flash") inside app/api/barista/route.ts without ever exposing secrets to the client bundle.
2. Upgraded app/api/barista/route.ts:
   - Step 1: Always runs recommendWithRules(preferences) first to obtain deterministic fallback and pre-filtered safeCandidatePool (ranked highest first).
   - Step 2: Checks authenticated Supabase session and calls consume_ai_quota() atomically; signed-out guests or quota-exhausted users fall back seamlessly to source: "rules".
   - Step 3 & 4: Sends up to top 25 compact safe candidates + sanitized preferences to Gemini with strict JSON schema output and 8000ms abort timeout; validates returned selectedSlug against safeCandidatePool so invalid, timed-out, or prompt-injected outputs automatically fall back to Rules Barista.
   - Step 5: Logs only error type/code on fallback (zero user notes/prompts/keys) and persists final recommendation row (source: "gemini" | "rules") to Supabase recommendations.
3. Updated components/menu/AiBaristaCard.tsx to display the Gemini Barista vs. Rules Barista badge, remaining daily AI picks, and safe fallback status note.
```



## Part 29 — Task 2 Prompt 7: Security Headers & Content Security Policy (`next.config.ts`)

```text
Prompt 7 — Configure Security Headers & Content Security Policy (next.config.ts):
1. Added async headers() in next.config.ts applying across all routes (source: "/:path*"):
   - X-Frame-Options: DENY
   - X-Content-Type-Options: nosniff
   - Referrer-Policy: strict-origin-when-cross-origin
   - Permissions-Policy: camera=(), microphone=(), geolocation=()
   - Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
2. Configured compatible Content-Security-Policy:
   - default-src 'self'
   - script-src 'self' 'unsafe-inline' (plus 'unsafe-eval' in development only)
   - style-src 'self' 'unsafe-inline'
   - img-src 'self' data: blob:
   - font-src 'self' data:
   - connect-src 'self' https://xodomjmcricuwyegcdal.supabase.co wss://xodomjmcricuwyegcdal.supabase.co (plus localhost ws in dev)
   - frame-ancestors 'none'; base-uri 'self'; form-action 'self'
3. Verified headers on HTTP responses and zero CSP violations or console errors across /, /explore, /journal, /cart, /order, and /orders in both Oat Milk and Dark Roast themes at 360px and 1440px.
```



## Part 30 — Task 2 Prompt 8: Final Adversarial Security Audit, Production Readiness Check & Deployment Prep

```text
Prompt 8 — Final Adversarial Security Audit, Production Readiness Check & Vercel Deployment:
1. Executed static secret & dependency audit confirming .env.local is git-ignored/untracked, GEMINI_API_KEY exists only in server route app/api/barista/route.ts, zero service_role references exist, and package.json contains only approved dependencies.
2. Verified Supabase database & RLS posture via Supabase MCP (get_advisors & execute_sql) and live PostgREST probes: rls_enabled = true on all 5 tables, waitlist is INSERT-only (0 rows on anon SELECT), brew_entries/recommendations/mock_orders/ai_usage isolate rows by auth.uid() = user_id, and place_mock_order & consume_ai_quota revoke anon execute (401 permission denied).
3. Verified npx tsc --noEmit, npm run lint, and npm run build (exit 0), route protection redirects (307 on /journal, /account, /orders), /api/barista guardrails (malformed JSON 400 without stack traces, oversized notes clamped, prompt injection with alcohol/allergen exclusions blocked safely), HTTP security headers + CSP, and 28/28 headless Chrome runs across all 7 routes, 360px/1440px viewports, and Oat Milk/Dark Roast themes with 0 console errors and 0 horizontal overflows.
4. Created docs/SECURITY_AUDIT.md with transparent PASS / UNRESOLVED findings and updated README.md with setup steps, environment variables, architecture overview, and Vercel deployment instructions.
```



## Part 31 — Conversational AI Barista Chatbot & Natural-Language Cart Actions

```text
Redesign AI Barista (AiBaristaCard.tsx + /api/barista) into a True Conversational Chatbot with Natural-Language Cart Actions:
1. Upgraded lib/barista-rules.ts:
   - Added baristaChatRequestSchema (1..8 turns clamped to 300 chars), longest-phrase drink alias resolver across all 111 COFFEES, parseCartIntentFromMessage() (extracting quantities 1..10 & validating every drink against safeCandidatePool), and recommendChatWithRules() for multi-turn context & safety refusal replies.
2. Upgraded app/api/barista/route.ts:
   - Preserves alcohol 18+ opt-in and allergen exclusion gates, atomic consume_ai_quota() cap, privacy-safe error logging, and automatic rules fallback.
   - Prompts Gemini (@google/genai) to return structured JSON { reply, recommendedSlugs, cartActions }, rejecting any out-of-pool or unsafe slug cleanly.
3. Replaced the 5-step form in components/menu/AiBaristaCard.tsx with a liquid-glass Barista Chat Window:
   - Header bar with Gemini/Rules status + compact safety filter pills (Dairy-Free, Egg-Free, Nut-Free, Soy-Free, 18+ Alcoholic Drinks opt-in).
   - Warm Barista greeting bubble + 4 clickable quick-reply chips, multi-turn message feed, typing indicator ("Barista is checking the roast shelf..."), inline Drink Match Cards (+ Add to Cart & Customize), and automatic Added to Bag confirmation cards syncing brewpath_cart ("brewpath-cart-updated").
```



## Part 32 — 6-Layer Hospitality AI Barista Architecture (`L0`–`L5` + `004_barista_rate_limit.sql`)

```text
Upgrade AI Barista to a Layered Conversational Chatbot (AiBaristaCard.tsx + /api/barista):
1. Layer 0 (app/api/barista/route.ts & supabase/migrations/004_barista_rate_limit.sql):
   - Enforces <= 4096-byte request body cap, strict Zod schema (.strict() rejecting unknown fields, message 1..300 chars, history of <= 4 plain user strings only—forbidding client assistant/system roles), and Postgres-backed rolling 60s rate limit per SHA-256 IP hash & authenticated user.
2. Layer 1 (lib/barista/normalize.ts):
   - Zero-library text normalization, repeated-letter collapsing (espressso -> espresso), typo alias map (espreso, capachino, amaricano, ice coffe), hand-written Levenshtein distance with length-scaled threshold, safety-filtered lookup, and "Did you mean X or Y?" ambiguity clarification (L1_CLARIFY).
3. Layer 2 (lib/barista/intent.ts):
   - Local cart proposals ({ slug, name, quantity }) with zero Gemini calls, zero prices, and zero direct server cart mutation; enforces integer quantities 1..10 and <= 5 lines per message while excluding allergen/18+ conflicting items (L2_CART).
4. Layer 3 (lib/barista/intent.ts):
   - Hospitality pre-gate classifying off-topic trivia/coding/prompt-extraction into 5 rotating canned coffee-bar deflections (L3_GATE) and ambiguous queries into deterministic rules fallback (L3_RULES), consuming zero Gemini calls or quota.
5. Layer 4 (lib/barista/pipeline.ts):
   - Signed-in descriptive requests only; invokes consume_ai_quota() right before Gemini, passes top 8 safe candidates + untrusted quoted message/history, enforces maxOutputTokens: 220, enum slug constraint, Zod validation <= 300 chars, and automatic rules fallback (L4_GEMINI / L4_FALLBACK).
6. Layer 5 (app/api/barista/route.ts & components/menu/AiBaristaCard.tsx):
   - Logs only { route, requestId, layer, tokens / errorType } without PII/messages/keys; UI renders warm greeting, safety pills, inline drink cards, and one-tap Confirm Add to Bag cards.
```



## Part 33 — Emily Barista Mascot Emblem & Persona Rebrand

```text
Generate Emily Barista Mascot Avatar, Clean Outer Background & Rebrand Barista to "Emily":
1. Generated 1:1 semi-realistic anime mascot emblem of Emily holding a layered iced coffee inside a concentric dark-brown circular coffee shop emblem on pure white background via image-generator, then flood-filled and anti-aliased the outer white background cleanly to transparent PNG at public/images/barista/emily-avatar.png (850x850, zero corner white box, preserving interior white shirt, foam, and thin white inner ring).
2. Updated components/menu/AiBaristaCard.tsx:
   - Replaced header sparkle badge with 48x48 circular Emily mascot portrait and updated header title to "Emily · Barista".
   - Updated every assistant bubble label to "EMILY" with a 20x20 circular Emily avatar thumbnail and updated the initial welcome greeting to "Hi, I'm Emily, your Brewpath Barista! What would you like to have today? Tell me the flavors or mood you're craving, or ask me to prep drinks for your bag."
3. Updated persona lines in lib/barista/intent.ts and systemInstruction in lib/barista/pipeline.ts consistently to Emily while keeping all 6 security/cost layers intact.
```



## Part 34 — UI Polish: Clean Navbar Menu Button & Emily Barista Header

```text
UI Polish — Clean Up Emily Barista Header Badges & Remove Duplicate Cart Badge from Hamburger Menu Button:
1. Removed the orange cart quantity badge from the top-left 3-line hamburger menu button in components/landing/Navbar.tsx while preserving the cart count badge on the top-right Navbar Cart icon button and beside My Cart inside SidebarDrawer.tsx.
2. Polished components/menu/AiBaristaCard.tsx header:
   - Changed title from "Emily · Barista" to "Emily Barista" (clean space, no middle dot).
   - Removed internal engineering badges ("Rules Barista" / "Gemini Barista" pill, daily quota readout, and "Safety Guardrails Active" pill) from the header while keeping all underlying 6-layer safety, quota, and rate-limit logic intact.
   - Replaced "Safety-filtered across X eligible drinks" with warm hospitality subtitle: "Your AI Barista, at your service."
```



## Part 35 — Global Copy Cleanup, Dev Tools Toggle Removal, Live Showcase Copy & README Screenshots

```text
Global Copy Cleanup (Remove Em-Dashes —), Disable Next.js Dev Tools Indicator, Refresh Landing Page Copy & Update README Screenshots:
1. Removed all em-dash (\u2014) characters across app/, components/, data/, and lib/ (including metadata titles and app/opengraph-image.alt.txt), leaving components/landing/Footer.tsx untouched. Replaced mid-sentence em-dashes with commas, colons, parentheses, or natural phrasing across 111 coffee entries, UI components, and Emily Barista rules/pipeline replies.
2. Disabled the floating Next.js Dev Tools button (N menu) by adding devIndicators: false in next.config.ts (confirmed zero custom debug/dev drawers exist).
3. Updated components/landing/AiBaristaTeaser.tsx to remove all outdated "Preview: coming soon" badges and replace them with live Emily AI Barista highlights + 4 live feature cards linking directly to /explore, /explore#ai-barista, /journal, and /order. Also cleaned HeroSection, ProblemSection, HowItWorksSection, and SidebarDrawer ("Guest session").
4. Captured fresh 1440px screenshots in both Oat Milk and Dark Roast themes via headless Chrome against npm run start into docs/screenshots/ and updated README.md to showcase the updated landing page, Coffee Book, Emily Barista, and Cart Customizer views.
```



## Part 36 — Fix /orders Date.now() Prerender Error, Remove Volume Subtitle & Scrub Card Back Hyphens

```text
Fix /orders Date.now() Prerender Error, Remove Volume Subtitle Line & Scrub Hyphens (-) from All Drink Detail Cards:
1. Added await connection() (from next/server) before createClient() and supabase.auth.getUser() inside OrdersServerGate in app/orders/page.tsx (and JournalServerGate in app/journal/page.tsx) so Next.js 16 cacheComponents + partialPrefetching defers request-time Supabase Auth checks cleanly past connection time with zero Date.now() prerender errors.
2. Removed the chapter subtitle paragraph beside the Volume tabs in components/menu/CoffeeBook.tsx while keeping hardcover cover metadata intact.
3. Scrubbed all hyphens (-), en-dashes (–), and em-dashes (—) across all 111 drink entries in data/coffees.ts (preserving numeric ratios like 1:2 / 1:1 and gram/milliliter units like 18g, 30ml, 150ml) and updated CAFFEINE_LABELS.none ("Caffeine free") in CoffeeBookPageCard.tsx, updating lib/barista-rules.ts (/dairy[\s-]+free/ and /half[\s-]+and[\s-]+half/) so allergen safety checks remain 100% intact.
```



## Part 37 — Single-Admin Account Lock & /admin Data Management Dashboard

```text
Build Single-Admin Account Lock (Create Account as Admin) & /admin Data Management Dashboard:
1. Applied supabase/migrations/005_single_admin.sql via Supabase MCP defining public.admin_registry (singleton_key boolean primary key default true check (singleton_key = true), admin_user_id uuid unique not null references auth.users(id) on delete cascade, admin_email text not null, created_at timestamptz default now()) with RLS enabled and direct anon/authenticated writes revoked.
2. Added SECURITY DEFINER RPCs (set search_path = public): is_admin_slot_available() (anon, authenticated), claim_admin_role() (authenticated only, atomic insert on conflict do nothing), check_is_current_admin() (authenticated only), plus admin-locked admin_get_dashboard(), admin_delete_record(), admin_clear_history(), admin_delete_user(), and admin_delete_self() RPCs so all user/history/self-deletion works cleanly via @supabase/ssr without referencing any elevated key in application code (per AGENTS.md).
3. Updated components/landing/AuthGatewayCard.tsx and app/auth/callback/route.ts: shows "Create Account as Admin" checkbox on the Create Account tab ONLY while is_admin_slot_available() returns true; handles both immediate-session claim_admin_role() and email-confirmation cookie claim handoff in /auth/callback; routes signed-in admins to /admin on Sign In and reveals "Admin Console" in SidebarDrawer.tsx strictly when check_is_current_admin() is true.
4. Protected /admin in lib/supabase/proxy.ts and app/admin/page.tsx (redirecting non-admin and logged-out visitors to /), implemented server-verified app/api/admin/{overview,cleanup,users/[id],self}/route.ts, and built components/admin/AdminDashboardWorkspace.tsx (Storage & Activity Overview, Orders/History Cleanup, User Management with self-delete protection, and Delete Admin Account slot reset).
```



## Part 38 — Persistent requested_admin Claim Flow & Sidebar "Admin Dashboard" Rename

```text
Fix Email-Confirmation Admin Claim Flow & Rename Sidebar Link to "Admin Dashboard":
1. Persisted requested_admin: true inside Supabase Auth options.data during Create Account when "Create Account as Admin" is checked (lib/auth.ts, AuthGatewayCard.tsx). Added resolveAdminStatusOnClient() in lib/admin.ts and updated app/auth/callback/route.ts, AuthGatewayCard.tsx (Sign In & Sign Up), and SidebarDrawer.tsx so any pending requested_admin: true account atomically invokes claim_admin_role(), clears requested_admin: false, evaluates check_is_current_admin(), and directs the admin to /admin.
2. Populated public.admin_registry via Supabase MCP for the existing confirmed initial account (8fc2e740-0c0d-4f94-beab-b5d1edb649fa / arghyapersonalhandel@gmail.com) so is_admin_slot_available() immediately returns false and "Create Account as Admin" is hidden until the admin deletes their account.
3. Renamed the admin link in SidebarDrawer.tsx from "Admin Console" to "Admin Dashboard" (/admin), rendered strictly when check_is_current_admin() returns true.
```



## Part 39 — Live Vercel Production Verification & README Update

```text
Verify Live Production Deployment (https://brewpath.vercel.app/) & Update README.md with Live Demo Link + Production Screenshots:
1. Audited live https://brewpath.vercel.app/ and https://brewpath.vercel.app/explore in headless Chrome across 1440px desktop and 360px mobile in both Oat Milk and Dark Roast themes:
   - Verified 0 console errors and 0 horizontal overflows across all checked viewports/themes.
   - Verified HTTP 200 for all 3 watercolor volume covers (volume-hot.png, volume-cold.png, volume-alcoholic.png).
   - Verified Emily Barista on live /explore cleanly deflects "write python code" at Layer 3 and converts "put 2 espreso and 3 ice coffe in my bag" into a Confirm Add to Bag cart proposal card.
   - Verified https://brewpath.vercel.app/admin returns 307 redirecting unauthenticated visitors cleanly to /.
2. Captured fresh 1440px production screenshots directly from https://brewpath.vercel.app/ into docs/screenshots/ (Landing Oat Milk & Dark Roast, 3-Volume Coffee Book + flipped Doppio details, Emily Barista Dark Cart Proposal & Light Discovery, Cart & Customizer Dark).
3. Updated README.md with a Live Demo badge & clickable link (https://brewpath.vercel.app/), full production feature & architecture summary (111-Drink Coffee Book, 6-Layer Emily AI Barista, Real-Time Brew Journal & Orders, Single-Admin Console), updated screenshots, and marked Task 4 Done.
```



## Part 40 — Cold-Cache Coffee Book Preloading, Gated Volume Switch & Image Compression

```text
Fix Cold-Cache Book Switch Animation & Preload Cover + First-Spread Drink Artwork (/explore):
1. Added deduplicated preloadAndDecodeImage(src, { highPriority }) in lib/coffee-images.ts (new Image() + fetchPriority="high" + img.decode()) and eager mount/spread preloading inside components/menu/CoffeeBook.tsx:
   - Mount immediately pre-decodes all 3 volume covers (volume-hot.png, volume-cold.png, volume-alcoholic.png) plus the first 4 drinks of Hot & Warm, Cold & Iced, and Alcoholic.
   - Spread effect pre-decodes the next 2 adjacent spread drinks on page navigation.
   - Configured loading="eager", decoding="async", priority, and explicit square containers on active CoffeeBookPageCard / CoffeeVisual renders to prevent layout shifts (CLS).
2. Implemented a deterministic 3-phase volume switch state machine (idle -> closing [340ms] + bounded cover/drink decode wait [450ms cap] -> requestAnimationFrame swap -> opening [440ms] with will-change: transform, opacity and cancellation tokens for rapid tab clicks).
3. Configured Cache-Control: public, max-age=31536000, immutable for /images/coffees/*, /images/covers/*, and /images/barista/* in next.config.ts, resized/optimized all oversized coffee/barista PNGs losslessly (~3.37 MB saved) and compressed volume covers from ~1.5 MB to ~199–256 KB each while preserving crisp watercolor detail.
```



## Part 41 — Smooth 3D Hardcover Close -> Cover Reveal -> Swing-Open Choreography

```text
Fix the Blank Dark Flash & Add Smooth 3D Hardcover Close/Open Animation on Volume Switch (components/menu/CoffeeBook.tsx):
1. Removed the outer AnimatePresence fade-out wrapper during closing so outgoing open pages stay visible underneath while the outgoing volume hardcover folds smoothly shut from the left spine (transformOrigin: "left center", rotateY(-95deg) + opacity: 0 -> rotateY(0deg) + opacity: 1 over 360ms with cubic-bezier(0.22, 1, 0.36, 1)).
2. Swaps seamlessly in requestAnimationFrame onto the pre-decoded incoming volume hardcover starting closed at rotateY(0deg) and opacity: 1 while the incoming spread sits ready beneath, holds the closed cover for a ~140ms tactile beat, and swings open cleanly from the left spine (rotateY(0deg) -> rotateY(-105deg) with backfaceVisibility: "hidden" and smooth fade-out over 520ms).
```



## Part 42 — Immediate Clicked Volume Hardcover Reveal & Swing-Open Animation

```text
Show Only the Clicked Volume's Hardcover Cover Reveal & Opening Animation (components/menu/CoffeeBook.tsx):
1. Removed the outgoing volume closing animation so clicking Hot & Warm, Cold & Iced, or Alcoholic immediately switches active volume state (chapter tab pill, sub-category chips, and Page 1–2 spread underneath) and displays ONLY the clicked volume's hardcover over the stage.
2. Configured the clicked volume hardcover to start at full opacity (opacity: 1, rotateY(0deg)) with a smooth 240ms settle-in (scale: 0.96 -> 1, y: 8 -> 0, cubic-bezier(0.22, 1, 0.36, 1)), hold briefly for 180ms so the user clearly reads the new cover, and swing open smoothly from the left spine (rotateY(0deg) -> rotateY(-105deg) + smooth fade-out over 500ms, backfaceVisibility: "hidden").
```



## Part 43 — Update Security Audit Status Across README & docs/SECURITY_AUDIT.md

```text
Update Stale UNRESOLVED Security Audit Rows in README.md & docs/SECURITY_AUDIT.md:
1. Updated docs/SECURITY_AUDIT.md and added a Security Audit Summary table to README.md reflecting the current verified production state on https://brewpath.vercel.app/:
   - Marked Cross-user runtime isolation (User A vs. User B & Singleton Admin RLS) as VERIFIED.
   - Marked Authenticated UI Quota & Order E2E Flow as VERIFIED.
   - Updated Supabase Security Advisors — Auth Leaked Password Protection (auth_leaked_password_protection) from UNRESOLVED to FREE-TIER LIMITATION (ACCEPTED).
```



## Part 44 — Security Review & Trusted Single-Admin Assignment (006_admin_trusted.sql)

```text
Security review of the single-admin feature (supabase/migrations/005_single_admin.sql, lib/admin.ts, lib/admin-server.ts, app/admin, app/api/admin, proxy.ts, AuthGatewayCard):
1. Removed "Create Account as Admin", the requested_admin metadata/cookie flow, fetchIsAdminSlotAvailable, and resolveAdminStatusOnClient from AuthGatewayCard.tsx, app/auth/callback/route.ts, SidebarDrawer.tsx, lib/auth.ts, and lib/admin.ts so public signup can never offer or accept an admin request.
2. Removed the self-delete / slot-reset path cleanly (deleted app/api/admin/self/route.ts, removed handleDeleteAdminSelf / Danger Zone UI from components/admin/AdminDashboardWorkspace.tsx, removed adminDeleteSelfSchema from lib/admin.ts).
3. Authored supabase/migrations/006_admin_trusted.sql (without editing 005_single_admin.sql and without applying 006 remotely) to drop claim_admin_role(), is_admin_slot_available(), and admin_delete_self(), revoke all table/function privileges from anon/public, require auth.uid() membership inside public.admin_registry directly in every admin RPC, and explicitly block deleting any admin account inside admin_delete_user().
4. Confirmed zero admin checks anywhere inspect user_metadata or browser-supplied values, documented TOTP MFA + optional aal2 enforcement, and verified anon and normal-user denial across admin RPCs and /api/admin/* routes using the publishable key.
```



## Part 45 — Independent Security Review & Honest Verification Audit (Post-006)

```text
Act as an independent security reviewer. Run every check in SECURITY_AUDIT.md plus all items below against the live codebase and Supabase database (note: 006_admin_trusted.sql has now been applied in Supabase). Report every single check honestly as PASS, FAIL, or UNRESOLVED with exact command/HTTP/SQL evidence, then update SECURITY_AUDIT.md (and any summary table in README.md if out of sync) so nothing is marked VERIFIED without recorded runtime evidence:
1. Cross-user isolation (two test accounts) across brew_entries, mock_orders, and recommendations.
2. Direct writes & sensitive reads using only the publishable key (mock_orders tampered price insert/update; ai_usage and mock_orders_export direct select).
3. Rate & quota limits triggering at boundary (order rate limit, waitlist rate limit, consume_ai_quota 20-request ceiling).
4. Admin authorization attempts by both anon and a normal authenticated user against every admin RPC and /api/admin/* route, confirming 006_admin_trusted.sql dropped claim_admin_role, is_admin_slot_available, and admin_delete_self.
5. Input & redirect probes (XSS payloads, /auth/callback open redirects, /.env, /.env.local, /api/admin/self).
6. Supply-chain & secret hygiene (full git log secret/service_role scan, npm audit, Next.js & React advisory check).
```



## Part 46 — Security Audit Remediations (007_lock_direct_mutations.sql, /api/waitlist Rate Limit & /auth/callback Guard)

```text
Close Direct Table Write Bypass, Add Order/Waitlist Rate Limits, & Harden /auth/callback (supabase/migrations/007_lock_direct_mutations.sql):
1. Authored supabase/migrations/007_lock_direct_mutations.sql (awaiting manual execution in Supabase SQL Editor) to drop mock_orders_insert_own, mock_orders_update_own, ai_usage_insert_own, ai_usage_update_own, ai_usage_delete_own, and waitlist_insert_public; revoke direct table write privileges; add a 10-orders-per-60-minutes rate limit inside place_mock_order; and enforce Postgres-backed rate limiting (5 req / 15 min) via submit_waitlist_entry.
2. Created app/api/waitlist/route.ts enforcing strict Zod validation, 4 KB body cap, SHA-256 IP hashing, HTTP 429 after 5 requests / 15 min (via submit_waitlist_entry RPC with in-memory fallback until 007 runs), and updated lib/waitlist.ts to call /api/waitlist.
3. Hardened app/auth/callback/route.ts to reject next.startsWith("/\\") alongside !next.startsWith("/") and next.startsWith("//").
4. Updated docs/SECURITY_AUDIT.md and README.md accurately reflecting that 007_lock_direct_mutations.sql awaits manual SQL Editor execution.
```



## Part 47 — Live Verification of Migration 007 & Audit Table Sync

```text
Executed live verification against Supabase after 007_lock_direct_mutations.sql was applied:
1. Verified direct authenticated INSERT/UPDATE on mock_orders, INSERT/UPDATE/DELETE on ai_usage, and direct INSERT on waitlist are denied (42501 / permission denied) while own-row SELECT remains intact.
2. Verified place_mock_order enforces max 10 new orders per 60 minutes while preserving idempotent retries at the limit, and fails on the 11th order.
3. Verified direct anon POST /rest/v1/waitlist returns HTTP 401 (42501), submit_waitlist_entry enforces 5 requests / 15 minutes per IP hash, and live /api/waitlist returns HTTP 429 on request 6.
4. Fixed the unescaped || Markdown pipe in the /auth/callback row of docs/SECURITY_AUDIT.md and updated all 3 rows + README.md Security Audit Summary to PASS.
```



## Part 48 — Independent Red-Team Evidence, IP Rate-Limit Header Check & Post-007 Live Chrome Verification

```text
Recorded final independent verification in docs/SECURITY_AUDIT.md and README.md:
1. Added Section 6 (Manual Red-Team Verification) documenting the 2026-12-15 independent external tester results (quantity abuse, malformed inputs, off-topic code-gen, and 5–6 prompt-injection/jailbreak probes blocked cleanly before Gemini with public.ai_usage remaining at 0 records).
2. Verified app/api/barista/route.ts and app/api/waitlist/route.ts extract the first hop of x-forwarded-for (fallback x-real-ip) and SHA-256 hash it with publishable-key salt; confirmed https://brewpath.vercel.app/ serves the deployed d44de50 baseline.
3. Executed headless Chrome CDP matrix on https://brewpath.vercel.app/ across / and /explore (1440px and 360px, Oat Milk & Dark Roast) plus /auth/callback?next=https://evil.com and ?next=/\evil.com with 0 console errors, 0 exceptions, and 0 horizontal overflow; updated browser verification row to PASS.
```



## Part 49 — Individual Indian Rupee (₹) Drink Pricing & Modifiers (Frontend + 008 SQL RPC)

```text
Switch All 111 Drink Prices & Modifiers to Individual Indian Rupee (₹) Market Pricing (Frontend + Server SQL RPC):
1. Added canonical `COFFEE_PRICE_INR_BY_SLUG` and required numeric `priceInr` across all 111 entries in `data/coffees.ts` (`getCoffeeBasePriceInr`).
2. Updated `lib/orders.ts` and `lib/cart.ts` with `LARGE_SIZE_SURCHARGE_INR = 40`, `PLANT_MILK_SURCHARGE_INR = 50`, `formatInr()`, and per-slug INR pricing (`calculateMockPrice`, `calculateCartItemUnitPrice`).
3. Replaced all USD `$` UI displays and hardcoded `(+$0.65)` strings across `components/cart/CartWorkspace.tsx`, `components/order/OrderGateway.tsx`, `components/orders/OrdersWorkspace.tsx`, and `components/admin/AdminDashboardWorkspace.tsx` with `formatInr()` (`₹`, whole-rupee formatting without redundant `.00`).
4. Authored `supabase/migrations/008_inr_drink_pricing.sql` (awaiting manual SQL Editor execution) updating `place_mock_order()` to compute canonical server-side INR totals from the 111-drink table (`+₹40` Large, `+₹50` Oat/Almond/Soy) while preserving all security, advisory lock, 10 orders/60m rate limit, and idempotency rules from `007`.
```



## Part 50 — Display Drink Base Price (₹) on Coffee Book Card Front (CoffeeBookPageCard.tsx)

```text
Display Each Drink's Indian Rupee (₹) Base Price on the Coffee Book Card Front (CoffeeBookPageCard.tsx):
1. Updated `components/menu/CoffeeBookPageCard.tsx` front header directly beneath the `PAGE XX` / category badge row into a balanced two-column row (`flex shrink-0 items-start justify-between gap-3`):
   - Left (`min-w-0 flex-1`): sub-category eyebrow and `Fraunces` drink name wrapping cleanly without collision on 360px mobile or 1440px desktop.
   - Right (`shrink-0 text-right`): drink base price rendered via `formatInr(coffee.priceInr)` (`Fraunces`, `tabular-nums`, theme token `text-accent-text`, zero hardcoded hex colors).
2. Verified in headless Chrome across 360px and 1440px in Oat Milk and Dark Roast themes across Hot & Warm, Cold & Iced, and Alcoholic tabs with zero overlap, zero horizontal overflow, and zero console errors.
```



## Part 51 — Recapture Updated INR (₹) Screenshots for README

```text
Recapture the 3 Updated INR (₹) Screenshots in docs/screenshots/ for README.md:
1. Captured high-DPI 1440px production screenshots directly from https://brewpath.vercel.app/ in headless Chrome:
   - `docs/screenshots/explore-book-light.png` (Oat Milk theme showing Espresso ₹140 & Doppio ₹165)
   - `docs/screenshots/explore-book-dark.png` (Dark Roast theme showing Espresso ₹140 & Doppio ₹165)
   - `docs/screenshots/cart-customizer-dark.png` (/cart in Dark Roast theme with 2x Espresso ₹280, 3x Large Oat Iced Coffee ₹855, expanded customizer showing (+₹40) & (+₹50), and ₹1,135 subtotal)
2. Visually inspected all 3 screenshots and confirmed zero $ currency signs remain and all README image links resolve cleanly on disk.
```



## Part 52 — Transient Network Retry & Friendly Barista Fallback (AiBaristaCard.tsx)

```text
Add Automatic 1-Retry + Friendly Fallback on Transient /api/barista Network Errors (AiBaristaCard.tsx):
1. Extracted `postBaristaWithRetry()` in `components/menu/AiBaristaCard.tsx` to automatically wait 500ms and retry once when `fetch("/api/barista")` rejects with a transient network or abort error (`TypeError` / `AbortError`), without double-submitting non-network 4xx/429 responses.
2. Replaced the technical fallback `"Could not reach /api/barista right now. Please try again in a moment."` with `"Emily stepped away from the espresso bar for a second, please try sending that again."` (maintaining em-dash-free UI copy).
```



## Part 53 — Future Scope (Brewpath 2.0 Ecosystem Roadmap) Added to README

```text
Add Complete "Future Scope (Brewpath 2.0 Ecosystem Roadmap)" Section to README.md:
1. Appended `## Future Scope (Brewpath 2.0 Ecosystem Roadmap)` to `README.md` right after `## Capstone Roadmap`, clearly separating planned Brewpath 2.0 evolution from the shipped Brewpath v1.0 production capstone.
2. Included an ASCII Brewpath 2.0 system architecture flow diagram, a 10-module Planned Functional Domains table, and an 8-phase implementation rollout table with zero em-dashes and verified Markdown formatting.
```



## Part 54 — Free GitHub Actions Keep-Alive Workflow for Supabase

```text
Add a Free GitHub Actions Keep-Alive Workflow for Supabase (.github/workflows/supabase-keep-alive.yml):
1. Created `.github/workflows/supabase-keep-alive.yml` triggered every 3 days (`0 6 */3 * *`) plus manual `workflow_dispatch`.
2. Uses `curl -f -sS` with `secrets.SUPABASE_URL` and `secrets.SUPABASE_ANON_KEY` (zero hardcoded URLs or keys) to ping both `${SUPABASE_URL}/rest/v1/` and a lightweight RLS-safe Postgres query (`${SUPABASE_URL}/rest/v1/brew_entries?select=id&limit=1`) so Supabase registers active DB traffic and fails visibly if unreachable.
```



## Part 55 — Keep .env.example Local-Only (Remove from GitHub Tracking)

```text
Remove .env.example from GitHub without deleting it locally:
1. Removed `!.env.example` from `.gitignore` so `.env*` ignores all `.env*` files including `.env.example`.
2. Ran `git rm --cached .env.example` so `.env.example` stays intact on local disk while being removed from Git tracking / GitHub `HEAD`.
3. Updated `docs/SECURITY_AUDIT.md` (`git ls-files .env*` lists 0 tracked files) and pushed to `main`.
```
