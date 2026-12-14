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
