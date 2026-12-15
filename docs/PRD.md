# GovForge — PRD v0.1

_v0.1 written Nov 20; corrected Nov 26 to match as-built; reordered Dec 14 into a standard PRD structure (problem statement, users, goals, scope, requirements, assumptions, open questions), with an open questions section added._

> Everything here is an assumption until interviews are done (0 of 12 completed as of Nov 20, 2026).

## Problem statement (assumption)
**Who:** the IT or operations lead at a small or mid-sized organization, who gets asked "which AI tools do we use, and are they safe?"

**Problem:** organizations adopting AI tools often don't know which tools their people use or what data goes into them. Staff paste client and personal data into AI tools nobody approved, so privacy and compliance risks go unmanaged.

**Today:** there is no list to answer from, and approving a new tool is informal or slow (H1, H2 below).

**Outcome we want:** every AI tool in one register, each with a consistent first-pass risk rating that a person reviews, so the lead can answer the question and show an auditor why.

## Target users
- **Primary:** IT or operations lead at a small or mid-sized organization (10–500 staff). *(Provisional)*
- **Secondary:** Risk, compliance or privacy reviewer.

## Goals and success measures
- Every AI tool in one place.
- A consistent first-pass risk assessment in minutes, not days.
- A reviewer can show an auditor what's in use and why.

**Success metric:** A first-time user adds a tool and gets its assessment in under 10 minutes.

## Scope (v1)
**Must**
- Add, edit and view tools in the register.
- AI assessment: risk level, 3 reasons, 3 recommended controls, numbered and short (Decision 014; was 3–5 in v1). Controls say what risk they lower and never claim to remove it; one can be a safer kind of tool or plan where it fits (Decision 019).
- "AI draft, review before relying on it" label plus reviewer override with a reason.
- Saving works even when the AI is down.
- One organization, sign-in required.

**Should (only if time)**
- Filter by risk level and team.
- Assessment history per tool.
- CSV export.
- "Review due" flag after 90 days. _(Built in v2 with 90, 180 or 365 days by risk level; Decision 018.)_

**Won't**
- Automatic discovery; enforcing controls; multiple organizations and role management; law-by-law mapping; approval workflow.

**Decided**
- Primary user = IT/ops lead (provisional).
- AI result = labeled draft with human override (not final, not gated).

### Non-goals
- Automatic discovery of tools on the network.
- Blocking or enforcing controls.
- Legal advice.
- Clause-by-clause mapping to specific laws. _(Dec 8 note: tagging reasons and controls with a small, verified list of relevant framework criteria (EU AI Act Articles 4, 5, 6, 50; NIST AI RMF core functions) is in scope as "relevant criteria", not a legal classification or compliance verdict. See Decision 013.)_

## Requirements: user stories and acceptance criteria

### 1. Add a tool
As an IT or operations lead, I want to add an AI tool my team uses to one shared register, so we have a single list of what's in use.
- Given I'm signed in, when I enter tool name, vendor, purpose, team and data types and click Save, then it appears in the register with today's date and me as owner.
- Given a required field (name, purpose, data types) is empty, when I click Save, then the form shows which field is missing and nothing is saved.
- **Failure cases:** empty register shows "No AI tools yet" + "Add your first tool"; invalid input shows an inline message and keeps what was typed; duplicate name warns "already in the register" with a link; save over 3 seconds shows a spinner and disables Save; saving never depends on the AI; each entry shows "Last updated".

### 2. Get an AI risk assessment
As the person approving AI tools, I want an AI-generated risk assessment for a tool, so I get a consistent first view of its risk without waiting days.
- Given a saved tool, when I click Assess, then within 30 seconds I see Low/Medium/High, 3 numbered reasons tied to what I entered, and 3 numbered recommended controls (Decision 014; was 3–5).
- It's labeled "AI draft, review before relying on it" with the date and inputs used.
- If I edit any input sent to the AI (name, vendor, purpose or data types) and save, the old assessment is marked "Out of date, re-assess". *(Widened from data types only by the tech spec on Nov 23, D2.)*
- **Failure cases:** too little information returns "Not enough information" and what to add (no guessed level); double-click is ignored while running; over 60 seconds stops with "Try again"; AI down shows "Assessment unavailable, your tool is saved, try again"; a reviewer can override the risk level with a reason, and the override is shown.

### 3. View the register
As an IT lead or compliance reviewer, I want every AI tool in one list with its risk level, so I can spot what needs attention.
- One row per tool: name, team, owner, risk level, date last assessed, sorted High first.
- Rows without an assessment say "Not assessed"; outdated ones say "Out of date".
- **Failure cases:** empty state as in story 1; the register loads even if the AI is down; it never shows another organization's data.

## Assumptions to test
The problem is an assumption until customer interviews test these.
- **H1:** Most small and mid-sized organizations have no central list of AI tools in use.
- **H2:** Approving a new AI tool is informal or slow because there's no consistent way to assess risk.
- **H3 (riskiest):** The people responsible would use a structured AI risk assessment with recommended controls.

## Risks
- AI rates a risky tool Low and people trust it.
- The register goes stale.
- Users paste sensitive data into descriptions.

## Evidence (added Dec 10, 2026)
Research grounding for the problem and for each feature. Read from abstracts; papers where only the title was available are not cited. Interviews remain the main test of H1 to H3.
- **Problem framing:** Papagiannidis, Mikalef & Conboy (2025, *JSIS*) define responsible AI governance as structural, relational and procedural practices, and note that principles and laws don't say how to operationalize them. GovForge is the operational layer for an SME: register (structural), owner and reviewer (relational), assessment and review cycle (procedural).
- **Shadow AI (supports H1):** practitioner input from Prof. Michael Cahalane (Dec 10): over-restriction drives shadow AI. Kathuria et al. (2026, *ISR*): employee-led AI projects succeed more than top-down ones.
- **End-user input:** Jung & Winter (2025, *JAIS*): organizations rely on vendor assessment materials; end users should be part of assessment.
- **Human oversight:** Smith et al. (2026, *ISJ*): human discretion is one of six trust-building practices. Basu et al. (2026, *ISR*): people weigh AI advice asymmetrically by direction, so GovForge tracks override direction.
- **Compliance behavior:** Wei, Zhang & Dong (2026, *ISR*): positive feedback raises AI-policy compliance, negative lowers it.
- Feature-by-feature table: [README, "Why each feature exists"](../README.md#why-each-feature-exists); decisions: [Decision 018](decisions/018-research-grounded-governance-features.md).

## Open questions
What we don't know yet, and where each answer will come from.
1. **Is the problem real for this user?** H1 to H3 are untested until customer interviews; H3, whether leads would use a structured assessment, is the riskiest. *(Interviews)*
2. **Is the IT or operations lead the right primary user?** Provisional until interviews. *(Interviews)*
3. **Does the risk floor make almost every tool High?** If so, loosen the Medium tier. *(Eval and interview feedback; [Decision 006](decisions/006-risk-floor-rules.md))*
4. **Are the 4 NIST AI RMF functions too broad to be useful?** If so, criteria-v2 adds NIST categories. *([Decision 013](decisions/013-framework-grounded-assessments.md))*
5. **Do 3 reasons and 3 controls cut a key risk?** If reviewers say so, add "Show more". *([Decision 014](decisions/014-three-numbered-items.md))*
6. **Should floor rules be editable per organization?** Needs roles first. *([Tech spec](tech-spec-ai-assessment.md), section 9)*
7. **Does the button lock need a server-side double-click guard?** V1 relies on the button lock. *([Tech spec](tech-spec-ai-assessment.md), section 9)*
