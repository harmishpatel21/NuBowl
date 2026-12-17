---
name: feature
description: Run the full NuBowl SDLC for a feature or bug fix — plan, branch, implement with tests, verify, review. Use when the user asks to build, add, change or fix something in NuBowl.
argument-hint: <what to build or fix>
---

Deliver this change through the NuBowl SDLC: $ARGUMENTS

1. **Plan** — use the `planner` agent to produce a plan for the request. Show the user the acceptance criteria and any open questions. If a question genuinely blocks the work, ask it; otherwise proceed with the proposed defaults.
2. **Branch** — if on `main`, create `feat/<short-slug>` (or `fix/<short-slug>` for bugs). Never commit to `main`.
3. **Implement** — make the change following `CLAUDE.md` rules. If prices / packs / payment methods / FSAs change, update `supabase/schema.sql` in the same change.
4. **Test** — add tests for every new branch of logic in `shared/` or `netlify/` (use the `test-engineer` agent for larger changes).
5. **Verify** — run `npm run verify`. Fix failures until it's green.
6. **Review** — run the `code-reviewer` agent on the branch and fix anything real it finds.
7. **Report** — summarise what changed, the tests added, the verify result, and anything the user must do by hand (e.g. re-run SQL in Supabase). Suggest `/ship` to open the PR.
