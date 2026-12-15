# Decision 020: Project metrics are dated snapshots, not live counts

**Date:** Dec 16, 2026 · **Stage:** Post-v1, documentation · **Status:** Proposed (approved by merging the PR)

## Decision
The headline numbers (automated tests, tenant-isolation checks, decision records, merged pull requests) are published as a snapshot with a verification date and the commit they were counted on. The README holds the snapshot in "By the numbers"; the portfolio and resume quote the same values as of that date. Links elsewhere carry no counts (for example, "Decision log" instead of "Decision log (19 decisions)").

The snapshot is re-checked when a change moves a number that matters to the story: new or removed tests, a new isolation check, or a new decision that changes how the product works. Documentation-only pull requests don't trigger a re-check, even though each one adds a merged pull request and sometimes a decision record.

Snapshot verified Dec 16, 2026, on `main` at `6d3c18a`: 133 automated tests, 21 separate tenant-isolation checks, 19 decision records, 26 merged pull requests.

## Why
The README said "Decision log (17 decisions)" while the folder held 19, and the portfolio and resume each carried their own copies of the counts. Every pull request changes at least one number, so live counts in three places go stale within a day, and a stale number reads as a careless one. A date and a commit make each number checkable and honest about when it was true.

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **Dated snapshot with commit (chosen)** | Numbers can lag the repo between re-checks, but every number states when it was true and how to recount it | A solo project where the README, portfolio and resume are updated by hand |
| Keep live counts everywhere, updated in every pull request | Always current, but every PR, including a typo fix, must edit three places; easy to miss one, which is how "17" happened | A team with a release checklist that already touches these files |
| Generate counts automatically (CI writes a badge or file) | No drift in the repo, but the portfolio and resume still copy by hand, and it adds tooling to maintain | Many contributors and frequent releases |

## What would change my mind
If a recruiter or interviewer reads a lagging number as an error, or the gap between snapshot and repo grows past a few pull requests, move to automated counts in CI.

## Counting method
- Automated tests: `npm test` (Vitest, default config). CI runs `npm ci` and `npm test` only.
- Tenant-isolation checks: test cases in `scripts/two-org-check.ts` (12) and `scripts/demo-isolation-check.ts` (9), run by `npm run check:orgs` with its own config against a live Supabase database. Never added to the 133.
- Decision records: files `001` to `NNN` in `docs/decisions/`; the index `README.md` isn't a decision.
- Merged pull requests: unique "Merge pull request #N" commits on `main`.
