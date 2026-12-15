# Decision 019: Recommended controls reduce risk; they never claim to remove it

**Date:** Dec 15, 2026 · **Stage:** Post-v1, expert feedback · **Status:** Proposed (approved by merging the PR)

## Decision
Every recommended control is framed as risk reduction, not risk removal, and the AI can suggest a safer kind of tool or plan when one fits:
- **Prompt v4.** Each control says what risk it lowers ("Turn off chat history to lower the chance client data is kept"). The AI may never say a control eliminates, removes or guarantees against a risk, or makes a tool safe. When a safer kind of tool or plan meets the same need with less risk, one of the 3 controls is a move to it ("Move this use to a company-managed enterprise workspace").
- **Results screen.** Under "Recommended controls": "These lower the risk; they don't remove it. Some risk remains after every control." Shown on every complete result, old or new.
- **Ship gate.** The AI eval now fails if any control uses "removes risk" wording (eliminate, guarantee, risk-free, prevents all and similar). Unit tests check the same rule on the demo samples.

## Why
Prof. Michael Cahalane reviewed the prototype on Dec 10. His advice: recommended controls should be about mitigating risk, not eliminating it, and should point to other tools where they help. The Otter summary of the call records the same point: a recommendation system that helps organizations "mitigate identified risks through specific governance controls."

This matters for the riskiest failure in the PRD: people trust a result too much. A control that reads as "this fixes it" invites the same over-trust as a risk level rated too low. Saying plainly that risk remains also fits the review-due dates (Decision 018): a tool with controls in place still gets reviewed again.

## Options
| Option | Tradeoff | When it wins |
|---|---|---|
| **Prompt and screen (chosen)** | Changes what the AI actually writes; the prompt change means the AI eval has to rerun before merge | When the wording of the AI's own output is the problem, as here |
| Screen wording only | Fastest, no eval rerun; the AI's controls can still read as if they solve the risk | If time were very short |
| Structured fields (each control linked to the reason it reduces, plus an "alternative tool" field) | Database change and a bigger build; more to review on every result | After interviews show reviewers want to trace each control to a reason |

## Sub-decisions
| # | Question | Chosen | Why |
|---|---|---|---|
| S1 | How specific is a "safer tool" suggestion? | **A kind of tool or plan; a product name only for the vendor's own plan** | The AI can't check another vendor's data terms, so naming a competitor would be advice GovForge can't stand behind |
| S2 | Hard validation or eval check for "removes risk" words? | **Eval check (ship gate) plus unit tests** | Rejecting a whole assessment over one word costs a retry and time for the user; the eval catches it before a prompt change ships |
| S3 | Rewrite the 5 demo samples? | **No, not in this change** | Their controls already read as actions with no "removes risk" claims (a unit test checks this), and ChatGPT's already moves the use to a company-managed workspace. Rewording them needs a new migration run on dev and prod first (Decision 016) for wording alone |
| S4 | Still exactly 3 controls with a staff-training one? | **Yes** | Decision 014 is unchanged; the safer-tool control replaces another control only when it fits |

## What would change my mind
- Reviewers in interviews ask which reason each control addresses → build the structured fields option.
- The eval shows the AI suggesting a safer tool for tools that were already a fine choice → tighten the rule or drop it.
- Interviewees want named alternative products → only with a verified list, like the framework criteria (Decision 013).
