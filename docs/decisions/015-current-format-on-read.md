# Decision 015: Show every result in the current format, without rewriting saved records

**Date:** Dec 10, 2026 · **Stage:** Post-v1, demo prep · **Status:** Decided · D3 revisited by [Decision 017](017-one-time-reassessment.md) · **Builds on:** [Decision 014](014-three-numbered-items.md)

## Decision
When the app reads an assessment, it shows it in today's format: 3 numbered reasons and 3 numbered controls with their framework tags. Saved records are not changed. Older results are reshaped when they are shown, so nobody has to re-assess a tool just to see the new layout.

## Context
Decision 014 changed the format for new assessments only. Right after it shipped, the register mixed three formats: up to 5 untagged items (before Dec 8), up to 5 tagged items (Dec 8 to 10), and the new 3 tagged items. A first-time visitor saw a different card on each tool, and the only fix in the UI was "Re-assess", which costs an AI call and uses up a demo visitor's daily limit.

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **Reshape on read (chosen)** | Older results show 3 of their 4–5 items; the full record stays in the database | When consistency matters and records must stay as they were made |
| Rewrite old records in the database | Consistent, but changes what the AI said and when, which breaks the audit trail | Never for AI results; acceptable only for pre-written sample data |
| Auto re-assess old results in the background | Fully current, but silent AI cost, new records nobody asked for, and overrides left on old versions | If the criteria list changes in a way that makes old results wrong |

## Sub-decisions
| # | Question | Chosen | Why |
|---|---|---|---|
| D1 | Which 3 of an older 5? | **The first 3, but a staff-training control (AI literacy tag) is kept if it was 4th or 5th** | Prompt v2 didn't rank items, and training is the control prompt v3 always includes; dropping it would make old and new results disagree |
| D2 | Pre-written demo samples | **Always shown with today's sample text and tags, from `src/lib/demo-samples.ts`** | Samples are content, not AI output, so updating them changes no one's history. Works even before migration 006 has run. A test checks the app copy matches migration 006 |
| D3 | Results from before tags existed (before Dec 8) | **Shown numbered, without tags, with a note to re-assess** (later: re-assessed once, see [017](017-one-time-reassessment.md)) | A tag is a claim about the tool. Adding one after the fact, without an AI run or a reviewer, would invent evidence |

## What would change my mind
An auditor asking to see all 5 original items on screen (→ a "Show the full record" link). A new criteria list that makes old tags misleading (→ background re-assessment with the reviewer told).
