# Decision 016: Database changes reach production before the code that needs them

**Date:** Dec 3, 2026 (recorded Dec 10) · **Stage:** Post-v1, Workstream 1 · **Status:** Decided and enforced

## Decision
Every database migration runs in dev, then in prod, **before** the pull request that depends on it is merged. Migrations only add things; they never drop or rename anything live code uses. The PR template has a required checkbox for this, and the release checklist in [operations.md](../operations.md) repeats it.

## Context: the incident
On Dec 3, PR #12 (public demo) was merged before migration 004 ran in prod. Every merge to `main` deploys straight to the live site, so the new code asked prod for a column (`organizations.is_demo`) that didn't exist. The register went blank for real users and "Try the demo" failed for about 30 minutes. No data was lost. The PR description said "run the migration first", but nothing enforced it. Details: [operations.md → Incidents](../operations.md#incidents).

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **Migrations first, additive only, checkbox in the PR template (chosen)** | Relies on a person ticking a box; no extra tooling | A solo project or small team with one release a day |
| Run migrations automatically on deploy | No human step, but a failed migration can take prod down mid-deploy, and Supabase free plan offers no safe hook for it | A team with staging data and rollback tooling |
| Feature flag every database-dependent change | Safest, but heavy for a one-person app | Many users and frequent releases |

## Why
The cheapest control that would have prevented the actual failure. Additive-only migrations also mean old code keeps working against a new database, so the order is always safe to follow.

## What would change my mind
A second incident despite the checkbox (→ a CI check that compares migration files to prod), or a second developer on the project.
