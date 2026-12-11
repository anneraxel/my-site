# CLAUDE.md — rules for working on this project

Read `PROJECT_PLAN.md` first. It holds every decision made so far (architecture, database, roles, URLs, phases). Also read `AGENTS.md` and use the documentation that matches the Next.js version in `package.json`, because newer Next.js versions differ from older ones.

## Who you are working with

- Rachelle is a **graphic designer, not a professional programmer**, on **Windows** (use Windows-friendly commands; she uses the VS Code terminal).
- Explain anything she must do herself (accounts, keys, SQL, deployment) as **simple, numbered, click-by-click steps**. Never assume she knows terminal or database terms; explain them in one plain sentence the first time.
- She refines the design **directly in the running website** (no Figma). After each visual change, tell her which page to open at `http://localhost:3000` and what to look at.
- Give her **complete files**, never partial snippets to merge by hand. Prefer creating or editing files yourself in the project.

## How to work

1. Work **one phase at a time** in the order in `PROJECT_PLAN.md`. Do not start the next phase until the current phase is tested and she approves.
2. At the end of every phase run: `npm run lint`, `npx tsc --noEmit`, `npm run build`, plus the phase checklist in the plan. Report results honestly, including anything that failed or was skipped.
3. **Never present placeholder functionality as finished.** If something is mocked, stubbed or hardcoded, label it clearly in the code and in your report, and list it as unfinished.
4. Build in small steps and keep `npm run dev` working. Commit to Git after each meaningful step with a clear message. Ask before pushing to GitHub for the first time in a session.
5. If a request conflicts with the plan, say so and explain the tradeoff before changing the plan. Update `PROJECT_PLAN.md` when a decision changes.

## Hard rules

- **No secrets in code or in Git.** Keys live only in `.env.local` (already git-ignored). Keep `.env.example` listing variable names with empty values. The repository is **public**, so treat every committed file as visible to everyone.
- The Supabase **secret/service key** is server-only: never import it into client components, never prefix it `NEXT_PUBLIC_`, and use it only for inviting/removing admin accounts.
- All editable content comes from the database through `src/lib/data/`. Do not hardcode content (text, prices, menus, colours, logo, contact details) in components.
- Every write goes through server-side actions that check the user's role (`requireRole`) and validate input with Zod. Never trust the browser.
- Every destructive action needs a confirmation dialog. Every action shows a loading state and a clear success or error message.
- Reuse components from `src/components/ui`. Keep spacing, type and colours consistent via design tokens (CSS variables fed by the brand settings).
- Sanitise any rich-text HTML before saving and before rendering.
