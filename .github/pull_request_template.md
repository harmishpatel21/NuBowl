## What & why
<!-- What does this change, and why? Link the issue if there is one (Closes #123). -->

## How it was tested
<!-- Tests added/updated, manual checks on the preview deploy, screenshots for UI changes. -->

## Checklist
- [ ] `npm run verify` passes locally (type-check, lint, tests, build)
- [ ] New/changed logic in `shared/` or `netlify/` has tests
- [ ] If prices, packs, payment methods or delivery FSAs changed: `supabase/schema.sql` updated **and** re-run in Supabase
- [ ] No secrets or personal data committed
- [ ] Checked the Netlify preview link posted on this PR
