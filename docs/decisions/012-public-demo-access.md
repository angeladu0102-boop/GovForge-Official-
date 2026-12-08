# Decision 012: Public demo access with a private sandbox per visitor

**Date:** Dec 3, 2026 · **Stage:** Post-v1, Workstream 1 · **Status:** Decided

## Decision
Signed-out visitors to the live URL land on the **sign-in page**, which offers **Try the demo** next to the sign-in form (amended Dec 3: no separate landing page). One click signs them in as a Supabase **anonymous user** (no email, no password) and creates their **own demo organization**, pre-filled with 5 sample tools whose assessments are already written (Low, Medium and High). Each sandbox is isolated by the same row-level security as real organizations. Demo visitors get **3 live AI assessments per 24 hours**, and **all demo visitors together get 100 per 24 hours**, checked before Claude is called. Sandboxes are deleted after 24 hours by a daily database job, or on demand with `scripts/reset-demo.mjs`.

## Options considered
| Option | Trade-off | When it wins |
|---|---|---|
| Shared demo account (prefilled credentials) | Simplest, no Supabase changes; but every visitor sees every other visitor's edits (one prank name is what the next recruiter sees), one shared AI cap is easy to drain, and a reset can wipe someone mid-visit | A live demo you run yourself |
| **Private sandbox per visitor (anonymous sign-in)** | More to build: anonymous sign-in, a sandbox function, limits, cleanup. In return, nobody sees anyone else's edits, and isolation reuses the existing org rules | A public link strangers click |

## Why
The link is public, so the main risk is visitors spoiling the demo for each other, not build effort. Reusing org isolation means no special demo code paths in security: a demo visitor is just a member of a small org. Seeding from pre-written samples costs nothing; only live assessments cost money, and they are capped.

## How it works (plain language)
- **Anonymous sign-in:** Supabase creates a real user with no email. Their session token says `is_anonymous: true`.
- **`create_demo_sandbox()`** (migration 004): runs in the database, only for anonymous users, only for themselves. It creates the org (`is_demo = true`), the member row and the 5 sample tools. Calling it twice returns the same sandbox.
- **AI limit:** before calling Claude, the assess route asks the database for demo AI usage in the last 24 hours (`demo_ai_usage()`). Over the limit → 429 "Demo limit reached, your tool is saved". If usage can't be read, it refuses (fails closed), so cost stays bounded.
- **Cleanup:** `purge_demo_sandboxes()` deletes demo orgs older than 24 hours (their tools and assessments go with them) and their anonymous users. Only the database admin role can run it. pg_cron runs it daily inside Supabase, so no admin key lives on Vercel.

## Consequences
- **Turn on before release (dev first, then prod):** Authentication → Sign In / Providers → "Allow anonymous sign-ins"; Database → Extensions → pg_cron; run migrations 004 and 004b.
- One front door: the sign-in page serves both real users and demo visitors. A demo visitor who returns in the same browser within 24 hours goes back to their own sandbox (chosen over always showing sign-in, or ending the demo when the browser closes).
- The release gate grows: 9 new demo isolation checks (13–21) run with `npm run check:orgs`. The original 12 are unchanged.
- Each `check:orgs` run creates 2 throwaway sandboxes; the daily cleanup removes them.
- A failed AI call (timeout, invalid output) costs money but saves no row, so it isn't counted. With a ceiling of 100 that's acceptable.
- Two quick double-clicks can let a visitor slightly exceed 3 (both checks pass before either saves). Acceptable; the global ceiling still bounds cost.

## Amendment, Dec 3: sign-ups on in prod
Supabase counts an anonymous visitor as a new sign-up, so with "Allow new users to sign up" off (Decision 010), every demo visitor is refused ("Signups not allowed"). Prod now has sign-ups **on**, with "Confirm email" kept on.
- **Risk:** GovForge has no sign-up page, but someone calling Supabase directly could create an email account.
- **Why it's acceptable:** such an account has no `members` row, so row-level security returns nothing from any table. That is the same "no organization" case the isolation checks already cover. Admins still create real accounts.
- **Watch:** Authentication → Users for unexpected email accounts. If they appear, add CAPTCHA (B11).

## Not done yet (backlog)
- **CAPTCHA on "Try the demo"** (Supabase recommends it for anonymous sign-ins). For now, Supabase's built-in rate limit on anonymous sign-ins (per IP, per hour) and the daily cleanup bound abuse. Add Turnstile if sign-ups spike.
- A cap on tools per sandbox (stops one visitor adding thousands of rows before cleanup).

## What would change my mind
Bots creating sandboxes faster than the rate limit allows (→ add CAPTCHA now). Recruiters asking to share a sandbox with a colleague (→ a shareable read-only "showcase" org). Demo AI spend above budget (→ lower the limits or make demo assessments sample-only).
