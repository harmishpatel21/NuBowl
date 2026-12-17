---
name: ship
description: Verify, commit, push the current branch and open a GitHub pull request for NuBowl.
disable-model-invocation: true
---

Ship the current branch as a pull request.

1. Refuse to continue if the current branch is `main` — tell the user to create a feature branch first.
2. Run `npm run verify`. If it fails, stop and report the failure.
3. Show `git status` and stage only files related to this change. Never stage `.env*` (except `.env.example`), `coverage/`, `dist/` or `.netlify/`.
4. Commit with a conventional message (`feat: …`, `fix: …`, `chore: …`, `test: …`, `docs: …`) describing the why.
5. Push with `git push -u origin HEAD`.
6. Open a PR against `main` with `gh pr create` (if `gh` is not installed, give the user the compare URL `https://github.com/harmishpatel21/NuBowl/compare/main...<branch>` instead). Fill in `.github/pull_request_template.md`: what & why, how it was tested, and tick the checklist items that are true. If `supabase/schema.sql` changed, say clearly in the PR that the SQL must be re-run in Supabase before/after merge.
7. Report the PR URL. CI will run checks, post a Netlify preview link, and Claude will review the PR automatically.
