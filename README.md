# NuBowl

Website and online ordering for NuBowl — healthy oats & smoothies delivered to Brampton, Etobicoke, North York, Scarborough and Vaughan.

**Stack:** React + Vite + Tailwind (frontend) · Netlify Functions (API) · Supabase (database) · Vitest + ESLint · GitHub Actions (CI/CD)

## Getting started

Requires Node 22 (`nvm use` reads `.nvmrc`).

```bash
npm install
npm run dev                 # site only, http://localhost:4000
```

To run the site **with** the `/api/*` functions locally, copy `.env.example` to `.env`, fill in the Supabase URL and public anon key, then:

```bash
npx netlify-cli dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run check` | TypeScript type-check |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run test` / `test:watch` / `test:coverage` | Vitest |
| `npm run build` | Production build into `dist/` |
| `npm run verify` | Everything CI runs: check → lint → test → build |

## Project layout

```
client/              React app (pages, components, shadcn/ui)
shared/              Pricing, packs, delivery area, order schema — used by browser AND functions
netlify/functions/   API endpoints (every file here is deployed as a function — no tests here)
netlify/lib/         Function helpers (Supabase client)
supabase/            Database schema + notes
test/                Function tests and shared fixtures
.github/             CI/CD workflows, PR/issue templates, Dependabot
.claude/             Claude Code agents, skills and permissions
```

## Development workflow

1. Branch off `main`: `feat/…`, `fix/…`, `chore/…`.
2. Make the change **with tests** (see `CLAUDE.md` for the rules — especially keeping `shared/` and `supabase/schema.sql` in sync).
3. `npm run verify`.
4. Open a PR. CI runs the checks, deploys a **Netlify preview** and comments the link, and Claude reviews the PR.
5. Merge → CI deploys to **production** and smoke-tests the live site.

### With Claude Code

| | |
|---|---|
| `/feature <request>` | Full SDLC: plan → branch → implement + tests → verify → review |
| `/ship` | Verify, commit, push and open the PR |
| `planner` agent | Plan with acceptance criteria and test cases (read-only) |
| `test-engineer` agent | Write/fix Vitest tests |
| `code-reviewer` agent | Review the branch against project rules before opening a PR |

On GitHub, mention **@claude** in an issue or PR comment to have Claude investigate, plan or implement.

## CI/CD

`.github/workflows/ci.yml`

| Trigger | Jobs |
|---|---|
| Pull request → `main` | verify → deploy preview (link commented on PR) |
| Push to `main` | verify → deploy production → smoke test (`/`, `/order`, `/price`, `/api/orders`) |

`verify` = type-check, lint, tests with coverage (summary on the run page), build, and a production dependency audit (fails on critical advisories).

### One-time setup

1. **GitHub secrets** (Settings → Secrets and variables → Actions):
   - `NETLIFY_AUTH_TOKEN` — Netlify → User settings → Applications → Personal access token
   - `NETLIFY_SITE_ID` — Netlify → Site configuration → Site details → Site ID
   - `CLAUDE_CODE_OAUTH_TOKEN` — for the Claude workflow, billed to your Claude Pro/Max plan. Create it with `claude setup-token` and install the Claude GitHub App (https://github.com/apps/claude) on the repo
2. **Stop Netlify's own Git builds** (Site configuration → Build & deploy → Continuous deployment → *Stop builds*) so every deploy goes through CI and only happens after tests pass. Function env vars (Supabase extension) stay on Netlify and keep working.
3. **Protect `main`** (Settings → Branches): require a PR and the *Type-check, lint, test, build* status check.
4. Optional: add required reviewers to the `production` environment (Settings → Environments) for a manual approval gate before prod deploys.

## Database

See [`supabase/README.md`](supabase/README.md). Schema changes are applied manually in the Supabase SQL editor.
