# Decision log

Each record says what was decided, the options considered, the tradeoff, and what would change my mind. I'm the product owner on GovForge; an AI coding agent proposes options and builds, and I decide.

## Start here
Seven records that show how the product thinks:
- **[006 Risk floor](006-risk-floor-rules.md):** the AI can raise a risk level but never lower it. Code sets a minimum from the data types, so the riskiest failure (AI rates a risky tool Low) can't happen.
- **[013 Framework citations](013-framework-grounded-assessments.md):** the AI may cite only a hand-verified list of EU AI Act and NIST AI RMF criteria, so tags are traceable and never made up.
- **[018 Research-grounded features](018-research-grounded-governance-features.md):** each new feature traced to a peer-reviewed IS finding and to the interview question it should answer.
- **[019 Controls reduce risk](019-controls-reduce-risk.md):** expert feedback turned into a prompt rule and a ship-gate check, so no control promises to remove a risk.
- **[012 Public demo](012-public-demo-access.md):** anyone can try it in a private sandbox, with per-visitor and global AI cost limits set in advance.
- **[016 Migrations before code](016-migrations-before-code.md):** the release rule written after a real 30-minute production incident.
- **[015 Current format on read](015-current-format-on-read.md) and [017 One-time re-assessment](017-one-time-reassessment.md):** a format change shown everywhere at once without rewriting the audit trail, then a decision revisited when the bar went up, with each earlier objection answered.

## All decisions
| # | Decision | Tradeoff accepted |
|---|---|---|
| [001](001-tracker-and-portfolio-format.md) | The repo is the source of truth for tracking | Docs live next to code, not in a separate tool |
| [002](002-stack-nextjs.md) | One Next.js app for pages and API | Less separation, much faster to ship for one person |
| [003](003-database-supabase.md) | Hosted Postgres (Supabase) from day one | A cloud dependency in exchange for real auth and row-level security |
| [004](004-ai-claude-haiku.md) | Claude Haiku with structured output, server-side only | A smaller model, checked by code, for speed and cost |
| [005](005-signin-supabase-auth.md) | Email and password, admin-created accounts | No self sign-up in v1 |
| [006](006-risk-floor-rules.md) | Code-enforced risk floor | Some results rated higher than the AI alone would |
| [007](007-archive-not-delete.md) | Archive tools, never hard delete (planned) | Storage kept for audit history |
| [008](008-rotate-test-passwords-admin-api.md) | Rotate test passwords with a local script | A manual step, but secrets never printed |
| [009](009-hosting-vercel.md) | Host on Vercel | Free plan limits |
| [010](010-separate-production-database.md) | Separate production database | Two databases to keep in step |
| [011](011-previews-use-dev.md) | Preview deploys use the dev database | Previews never touch real data |
| [012](012-public-demo-access.md) | Public demo, private sandbox per visitor | AI cost capped per visitor and per day |
| [013](013-framework-grounded-assessments.md) | Cite only verified framework criteria | Coarser tags in exchange for tags that can be checked |
| [014](014-three-numbered-items.md) | 3 short, numbered reasons and controls | Less detail per result, easier to review and discuss |
| [015](015-current-format-on-read.md) | Show old results in the current format | Older results show 3 of their items on screen |
| [016](016-migrations-before-code.md) | Database changes reach prod before code | A manual checkbox instead of automation |
| [017](017-one-time-reassessment.md) | Re-assess untagged results once, dry run first | A manual run, with cost and scope shown before anything is written |
| [018](018-research-grounded-governance-features.md) | Shadow-AI status, review due and insights, grounded in IS research | No vendor data terms yet; insights calculated, not stored |
| [019](019-controls-reduce-risk.md) | Controls reduce risk, never claim to remove it; suggest a safer kind of tool where it fits (expert feedback) | A prompt change and eval rerun; demo samples left as they are |
| [020](020-dated-metrics.md) | Project metrics are dated snapshots, not live counts | Numbers can lag the repo between re-checks |
