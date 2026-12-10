# Decision 017: Re-assess untagged results once, by a run the owner starts, with a dry run first

**Date:** Dec 10, 2026 · **Stage:** Post-v1, demo prep · **Status:** Decided · **Revisits:** [Decision 015](015-current-format-on-read.md) D3

## Decision
Every result in a real organization must show the current format, including framework tags. Results saved before tags existed (before Dec 8) get one new AI assessment each, through the same pipeline as the Re-assess button. A script does it once, started by the owner. It saves a new result and keeps the old one in the history unchanged.

## Context
Decision 015 made every result *look* the same (3 numbered items), but kept results from before Dec 8 untagged, with a note to re-assess. Its reason was sound: a tag is a claim about the tool, so adding one without an AI run would invent evidence. As the product owner I then set a stricter bar: a reviewer opening any tool should see the same card, tags included, with no "re-assess" chores left over. The only honest way to get tags is to actually re-assess. Decision 015 had rejected background re-assessment for three reasons, so this decision is built to answer each of them.

| Concern from Decision 015 | How this run answers it |
|---|---|
| Silent AI cost | A dry run is the default. It lists every tool it would re-assess and the estimated cost (about $0.003 each) and writes nothing |
| New records nobody asked for | The owner starts it, once, and must type the target database's project ref to write. A wrong ref stops the run before any change |
| Overrides left on old versions | Results with a reviewer override are **skipped and listed**, never re-assessed. A new result would hide a person's decision |

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **One-time owner-run script, dry run first (chosen)** | A manual step, but cost and scope are visible before anything is written | A small number of old results and one format change |
| Keep Decision 015 D3 (untagged + "re-assess" note) | No cost, but the register still shows two kinds of card | If tags didn't matter to reviewers |
| Infer tags from the old text, no AI call | Free, but invents evidence; the same objection as before | Never |
| Background job that re-assesses on its own | No manual step, but silent cost and records nobody started | If old results go stale regularly (for example, every criteria list change) |

## Sub-decisions
| # | Question | Chosen | Why |
|---|---|---|---|
| D1 | Which results? | **Each tool's newest result, if complete and untagged, in real organizations only** | The newest result is what the app shows. History stays as it was. Demo sandboxes use pre-written samples (015 D2) |
| D2 | Which tool details go to the AI? | **Today's details, exactly as the Re-assess button sends them** | The new result then matches the tool as it is, so it isn't flagged "out of date" the moment it's saved |
| D3 | If the AI comes back with "Not enough information" or fails | **Keep the old result and list the tool** | A batch run should never swap a complete result for a less useful one; a person should look at it |
| D4 | Who is the new result attributed to? | **The person who made the original assessment, with the prompt shown as "v3 (batch)"** | It's a re-run of their assessment, and the label shows on the result that no one clicked the button |
| D5 | Where does the logic live? | **Planning in `src/lib/reassess.ts` with unit tests; the AI calls and saves in `scripts/reassess-untagged.ts`** | The part that decides what changes is tested without a database or an AI key |

## How to run it
1. Put `SUPABASE_SERVICE_ROLE_KEY` and `ANTHROPIC_API_KEY` in the env file for the target database.
2. `npm run reassess` for the dry run. Read the list and the cost.
3. `REASSESS_APPLY=<project-ref> npm run reassess` to apply. Dev first, then prod (the same order as [Decision 016](016-migrations-before-code.md)).
4. Take the service role key out of the env file afterwards ([Decision 008](008-rotate-test-passwords-admin-api.md)).

## What would change my mind
A larger register, where even a one-time run costs real money (→ re-assess only tools a reviewer opens). A new criteria list that makes many tags stale at once (→ make this a repeatable job, still dry run first).
