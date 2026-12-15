# Project Rules

Follow these rules in every task:

- **Stack:** Next.js (latest stable), App Router, TypeScript, Tailwind CSS v4.
- **Responsive:** Mobile first. Must work from 360px to 1440px with no horizontal scroll.
- **Rendering:** Server components by default; client components only where interaction needs them.
- **Styling & Colors:** Colors come only from CSS variables in `app/globals.css`. No hard-coded hex in components.
- **Accessibility:** Semantic HTML, keyboard support, visible focus, readable contrast, respect `prefers-reduced-motion`.
- **Content Integrity:** No placeholder lorem ipsum, fake testimonials, fake user counts or invented statistics.
- **Architecture & Dependencies:** Keep components small. Do not add libraries beyond `next-themes`, `motion`, `zod`, `lucide-react`, `@supabase/supabase-js`, `@supabase/ssr`, and `@google/genai` without asking.
- **Security:** Never commit secrets or `.env` files (such as `.env.local`). Never use or reference a Supabase `service_role` key anywhere in the codebase.
- **Verification:** After each task: run lint and a production build, fix all errors, check it in the browser, commit, and run `git push origin main` to keep https://github.com/ArghyaBhattacharya123/Datheon_Vibe_Coding_Mastery_-_Capstone_Project continuously updated.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
