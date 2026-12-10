# Decision 014: Show exactly 3 short, numbered reasons and 3 controls

**Date:** Dec 10, 2026 · **Stage:** Post-v1, demo prep · **Status:** Decided

## Decision
Every new assessment shows exactly 3 reasons and 3 recommended controls, numbered 1 to 3, most important first. Each is one short sentence of at most 15 words. When staff will use the tool themselves, one control is a short staff training, cited to EU AI Act Article 4 (AI literacy). Prompt version moves from `v2` to `v3`.

## Why
A live walkthrough showed the card was hard to talk through: 5 long reasons and 5 long controls, with bullets nobody could point to. A reviewer in a meeting needs to say "control 2" and have everyone look at the same line. Three short items also read faster for the IT or ops lead, who wants the first view in minutes (PRD goal 2).

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **Exactly 3, numbered, short (chosen)** | Less detail per assessment; the reviewer can still add notes in an override | When the card is read aloud, shared on screen or skimmed |
| Keep 3–5, add numbers only | Numbers help pointing, but the card stays long | When completeness matters more than speed |
| 3 shown, "Show more" for the rest | Extra UI and stored data nobody may open | If reviewers ask for the extra items |

## Sub-decisions
| # | Question | Chosen | Rejected | Why |
|---|---|---|---|---|
| D1 | What if the model still sends 4 or 5? | **Keep the first 3 (the prompt asks for most important first)** | Treat it as invalid and retry | A retry costs time and money and can end in "unavailable"; the extra items are lower priority by design. Fewer than 3, a bad citation or an item over 200 characters is still invalid |
| D2 | Hard length limit in code | **Stays 200 characters**; the prompt asks for 15 words and the tool schema for 120 characters | Cut the code limit to 120 | A slightly long sentence shouldn't fail the whole assessment (plan E in t2-plan.md) |
| D3 | Older assessments with 4–5 items | **Shown as stored, numbered 1–5** | Re-run or trim them | Never change a saved record; re-assess to get the new format |

## What would change my mind
Reviewers saying a key risk got cut (→ "Show more" option). The eval showing the model often drops the training control or the main data risk (→ adjust the prompt).
