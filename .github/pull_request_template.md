## Why

## What

## Release gate
- [ ] `npm test` passes and `npm run build` passes
- [ ] AI eval (`npm run eval`) passes, if the AI prompt, model or assessment code changed
- [ ] Isolation (`npm run check:orgs`) passes, if the database, sign-in or API changed
- [ ] Clicked through the preview against the acceptance criteria

## Before merging (prod)
- [ ] **No database or Supabase change** in this PR, **or** the migration and any Supabase settings are already applied in **govforge-prod** (run in dev first). Merging deploys to the live site at once.
- [ ] No new environment variable, **or** it's set in Vercel for Production and Preview

## After merging
- [ ] Live smoke test (see docs/operations.md → Release checklist)
