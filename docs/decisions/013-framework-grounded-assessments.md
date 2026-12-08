# Decision 013: Ground AI assessments in a verified, versioned list of framework criteria

**Date:** Dec 8, 2026 · **Stage:** Post-v1, Workstream 2 · **Status:** Decided (build not started)

## Decision
The AI may cite only criteria from a fixed, versioned list in the repo (`src/lib/frameworks/criteria-v1.ts`): 4 EU AI Act entries (Articles 4, 5, 6 and 50) and the 4 NIST AI RMF 1.0 core functions (Govern, Map, Measure, Manage). Each entry has an official source link and was verified by Ang against the source on Dec 8, 2026. Citations show on the risk card as clickable tags, are checked in code, and are covered by the eval. The rules floor, the "AI draft" label and the reviewer override are unchanged.

## Sub-decisions (options considered)
| # | Question | Chosen | Rejected | Why |
|---|---|---|---|---|
| D1 | How detailed is the list? | **EU articles + NIST's 4 functions (8 entries)** | NIST categories (~23); subcategories (70+) | Every entry can be verified by hand today; the list is versioned so v2 can add categories |
| D2 | What do citations attach to? | **Each reason and control cites 1–2 IDs** | One tag list per assessment | Traceability: an auditor sees why each control is there (PRD goal 3). Costs a migration |
| D3 | What if the AI cites an unknown ID? | **Output is invalid → existing single retry → "unavailable"** | Drop the bad ID and keep the rest | The schema in code is the final authority (spec 3.4); a made-up citation undermines the feature. The output schema only allows listed IDs, so this should almost never happen |
| D4 | Does this break the "no legal advice / no law-by-law mapping" non-goal? | **No: tags mean "relevant framework criteria", not a legal classification; "Not legal advice" shown** | AI assigns an EU AI Act risk tier as a verdict | A verdict is close to legal advice. GovForge's "High" is not the EU AI Act's "high-risk" and the UI must keep them separate |

## D11 (Dec 8, from the eval): cite only criteria that apply
The first v2 eval run cited `EU-AIA-HIGH-RISK` on a marketing chatbot (E1) and Copilot (E4) to say it *doesn't* apply, which would read as a warning on the risk card. **Chosen:** a prompt rule ("never cite a criterion to say it does not apply") plus an eval check that E1/E4 don't cite it. **Rejected:** leaving it (misleading tags). Prompt stays `v2` because v2 was never released.

## Open items settled by default (Dec 8)
- **No "minimal risk" entry:** the Act has no article defining it, so there is nothing to cite. Low-risk tools typically cite Article 4 plus NIST.
- **Annex III is not its own entry** (its title was not confirmed); it is mentioned inside the Article 6 entry.
- **Links jump to the exact section** (EUR-Lex `#art_4`, `#art_5`, `#art_6`, `#art_50`; NIST `#ssec:govern`, `#ssec:map`, `#ssec:measure`, `#ssec:manage`). Each anchor was checked against the matching heading on the official page (Dec 8); click-check by Ang pending (test-results §8).
- **Source versions:** EU AI Act = Official Journal text (a consolidated version dated 27/07/2026 exists); NIST AI RMF = 1.0 (a revision is in progress). Moving to newer texts means a new `criteria-v2`; old assessments keep their v1 citations.

## Patterns borrowed
VerifyWise (open-source AI governance tool) inspired the idea of a fixed criteria list and framework tags. No code or text was copied.

## What would change my mind
Interviewees saying the 4 NIST functions are too broad to be useful (→ criteria-v2 with NIST categories). The eval showing the model often fails D3 validation (→ reconsider dropping unknown IDs). A reviewer reading a tag as a legal verdict (→ stronger wording or hide EU tags behind "show frameworks").
