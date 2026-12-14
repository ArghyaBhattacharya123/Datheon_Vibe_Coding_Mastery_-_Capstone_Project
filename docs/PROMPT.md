# Project Prompts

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
