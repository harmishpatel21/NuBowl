# NuBowl

Marketing site + online ordering for NuBowl (healthy oats & smoothies, delivery to Brampton, Etobicoke, North York, Scarborough and Vaughan).

## Stack
- **Frontend:** React 18 + Vite 5 + Tailwind + shadcn/ui, routing with `wouter`. Lives in `client/`.
- **API:** Netlify Functions in `netlify/functions/` (`/api/orders`, `/api/subscribe`).
- **DB:** Supabase. Tables are RLS-locked; functions call `place_order()` / `subscribe()` (SECURITY DEFINER) with the public anon key. Schema: `supabase/schema.sql`.
- **Shared logic:** `shared/` — pricing, packs, delivery area, order validation (zod). Used by both the browser and the functions.

## Commands
```bash
npm run dev            # Vite dev server on :4000 (no API; use `npx netlify-cli dev` for functions)
npm run check          # tsc type-check
npm run lint           # eslint
npm run test           # vitest (unit + function tests) — use this, not bare `npx vitest` (Windows drive-letter workaround in scripts/vitest.mjs)
npm run test:coverage
npm run build          # -> dist/
npm run verify         # check + lint + test + build — run before every PR
```

## Rules
- **Prices are computed server-side.** Never trust totals from the browser. `place_order()` in SQL is what is charged.
- **Keep `shared/` and `supabase/schema.sql` in sync**: pack ids/names/cups/prices, delivery fee, payment methods and delivery-area FSAs. `shared/schema-sync.test.ts` enforces this. SQL changes must also be re-run manually in the Supabase SQL editor — call this out in the PR.
- **Tests:** shared logic tests sit next to the file (`shared/*.test.ts`). Function tests go in `test/functions/` — **never** put tests or helpers in `netlify/functions/`: Netlify deploys every file there as a function. Mock `netlify/lib/supabase` in function tests; never hit a real database.
- Any change to `shared/` or `netlify/` needs tests. UI-only changes need at least a manual check on the PR preview deploy.
- `client/src/components/ui/` is generated shadcn/ui code — don't hand-edit unless necessary.
- Use the public anon/publishable Supabase key only. Never add the service-role key. Never commit `.env`.
- Path aliases: `@/` → `client/src/`, `@shared/` → `shared/`.
- **Lockfile:** CI runs `npm ci` on Linux. A `package-lock.json` written by `npm install` on Windows can lay out optional peer deps (`ajv`, `picomatch`) differently, and Linux `npm ci` then fails with "package.json and package-lock.json are not in sync". Fix by regenerating the lockfile on Linux (WSL/Docker: `npm install` in a copy, then copy `package-lock.json` back) — don't hand-edit it. Prefer letting Dependabot (Linux) do dependency bumps.

## SDLC
1. **Plan** — non-trivial work starts with the `planner` agent (or `/feature`), producing a short plan with acceptance criteria and test cases.
2. **Branch** — `feat/…`, `fix/…`, `chore/…` off `main`. Never commit directly to `main`.
3. **Implement + test** — write/extend tests alongside the change (`test-engineer` agent can help).
4. **Verify** — `npm run verify` must pass.
5. **Review** — `code-reviewer` agent locally; CI also runs an automatic Claude review on the PR.
6. **Ship** — `/ship` opens the PR. CI runs checks and deploys a Netlify preview; merging to `main` deploys to production after checks pass, followed by a smoke test.

## Code review checklist
- Correctness of pricing, delivery-area and date-window logic (Toronto timezone; tomorrow .. +30 days).
- Input validation on every function; honeypot (`company`) still rejected; no client-supplied price reaches the DB.
- SQL/TS sync rule respected; schema changes flagged for manual application.
- No secrets, no PII in logs beyond what's needed.
- Tests cover new branches, including failure paths (400/405/500/503).
