# Decision 018: Shadow-AI status, review due and register insights, each grounded in IS research

**Date:** Dec 10, 2026 · **Stage:** Post-v1, interview prep · **Status:** Proposed (approved by merging the PR)

## Decision
Add three small features, chosen because each one gives a research-led interview something concrete to react to:
- **A. Shadow-AI status and "need it meets".** Every tool is *Approved*, *In use, not approved*, or *Requested*, with the need it meets in the user's words. New columns `tools.status` and `tools.need` (migration 007).
- **C. Review due.** Each assessed tool gets a next-review date: High 90 days, Medium 180, Low 365 after the last assessment, using the reviewer's override if there is one. Calculated on read; no column.
- **D. Register insights.** Three panels above the register: shadow-AI count, reviewer overrides that raised vs lowered the AI/rules level, and the teams where AI-literacy training should start. Calculated on read; no column.

The demo sandbox is seeded with governance examples (2 unapproved tools in different teams, 1 request, 1 override up and 1 down), so the insights are never empty on a live call.

## Why these, and the evidence behind each
I read the abstracts of the papers below (Dec 10). Where only the title was available, the paper is not cited.

| Feature | Evidence (what the paper found) | What I want to learn in interviews |
|---|---|---|
| A. Status + need | Jung & Winter (2025, JAIS): most organizations assess Gen AI with the vendor's own materials; end users should be part of the assessment. Kathuria et al. (2026, ISR): of 176 projects, employee-led ones succeeded more; over 83% of failures were imposed top-down. Practitioner input (Prof. Michael Cahalane, Dec 10): over-restriction pushes people to shadow AI. | Is a self-reported status and need enough end-user input? |
| C. Review due | Papagiannidis, Mikalef & Conboy (2025, JSIS): responsible AI governance is structural, relational and procedural practices, and principles don't say how to keep it going through monitoring and evaluation. Also NIST AI RMF "Manage". | Is risk-based review timing the right procedural practice for an SME? |
| D. Override direction | Basu, Dennis, Garimella & Han (2026, ISR): experts accepted AI advice *against* investing but discounted AI advice *for* it, and not human advice the same way. | Do reviewers argue AI levels down more than up? Is this metric a fair test? |
| D. Training priority | EU AI Act Art. 4 (AI literacy). Wei, Zhang & Dong (2026, ISR): positive feedback raised AI-policy compliance and negative feedback lowered it, so logging shadow AI is framed as "not a penalty". | Is unapproved use a good signal of where training is needed? |

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **A + C + D, C and D calculated (chosen)** | One migration and no AI eval rerun; C and D have no stored history | Interview prep: several features to walk through, low risk |
| All four, including vendor data terms (deployment type, DPA, trains on data) and a new risk-floor rule | More complete, but changes assessment inputs, so the AI eval must rerun, and no interview lined up tests it | After interviews show buyers ask for contract fields |
| A only | Smallest change | If time were very short |
| Mock C and D in the demo only | Fastest, but a demo that isn't real can't be defended in a technical interview | Never for this product |

## Sub-decisions
| # | Question | Chosen | Why |
|---|---|---|---|
| D1 | Default status for existing and API-created tools | **Approved** | They were added by the person running the register; old clients keep working |
| D2 | Does status or need go to the AI? | **No, not yet** | It would change the inputs and require an eval rerun; status is a governance fact, not a risk input |
| D3 | Review intervals | **90 / 180 / 365 days** | V1 scope already named "Review due after 90 days"; riskier tools are reviewed sooner |
| D4 | Training priority rule | **Teams with unapproved use first, then High-risk tools; teams with neither left out** | Unapproved use means AI without guidance; a simple, explainable rule to test in interviews |
| D5 | Demo overrides | **One up (Canva AI Low → Medium), one down (GitHub Copilot Medium → Low)** | Shows both directions with believable reasons |

## What would change my mind
- Interviewees say status should be set by a reviewer, not self-reported → add an approval step.
- Reviewers mostly override in one direction → show the override rate per AI level and revisit the prompt or floor.
- Buyers ask for contract terms first → build vendor data terms next.
