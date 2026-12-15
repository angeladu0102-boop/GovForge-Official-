# GovForge — Test results (Stage 5)

**Date:** Nov 23, 2026 · **Branch:** `test/stage-5` · **Purpose:** the gate before deploying V1 (Stage 6).
Each section has a pass/fail result. The deploy gate at the end passes only if every section passes.

| Section | Result |
|---|---|
| 1. Unit tests | ✅ PASS (60/60) |
| 2. Acceptance T1–T3 | ✅ PASS |
| 3. AI eval (E1–E6 real, E7 stubbed floor) | ✅ PASS |
| 4. Two-organization isolation | ✅ PASS (12/12 database, 6/6 API) |
| 5. AI timeout (over 60 s) | ✅ PASS (after fixing bug B7) |
| 7. Continuous integration (every PR) | ✅ PASS (83/83) |
| 8. Workstream 2: framework citations (Dec 8) | 🟡 Unit tests, eval, click-through PASS; prod migration before merge |
| 9. Controls reduce risk, prompt v4 (Dec 15) | 🟡 Unit tests 133/133, type check, lint and AI eval PASS; click-test before merge |

---

## 1. Unit tests: ✅ PASS (60/60)
`npm test`: 5 files, 60 tests, under 1 second, no network, no cost. Also `npm run lint` clean, `npx tsc --noEmit` clean, `npm run build` succeeds.

| File | Tests | What it covers |
|---|---|---|
| `src/lib/risk-rules.test.ts` | floor for every data type, `max(floor, AI)` | [D1], [D5] |
| `src/lib/assessment.test.ts` | 12 kinds of bad AI output rejected, thin input, out of date, override input | [D2], [D4], validation |
| `src/lib/register.test.ts` | register sort order, newest assessment wins | T3 |
| `src/lib/assessment-ai.test.ts` **(new)** | 6: floor raises a low AI answer (3), timeout + retry (2), outage (1) | [D1], [D3] |
| `src/app/api/tools/[id]/assess/route.test.ts` **(new)** | 2: timeout → 504, AI down → 502, nothing saved either way | [D3], T2 failure cases |

## 2. Acceptance T1–T3: ✅ PASS
Run by hand by Angela against each ticket's acceptance criteria in [tickets.md](tickets.md). Details in [BUILD_LOG.md](BUILD_LOG.md).

| Ticket | Date | Result | Notes |
|---|---|---|---|
| T0 Sign-in | Nov 20 | ✅ 6/6 | Signed out → sign-in page; API → `401` |
| T1 Add / edit / view tools | Nov 23 | ✅ 7/7 | Check 5 (duplicate name) failed first ("Chat GPT" vs "ChatGPT"); fixed, then passed |
| T2 AI risk assessment | Nov 23 | ✅ 8/8 | Incl. floor, double-click, out of date, not enough info, override, AI down |
| T3 View the register | Nov 23 | ✅ all checks | Columns, labels, High-first sort, out of date, loads with AI down, `401` signed out |
| B1 Blank "Add tool" form | Nov 23 | ✅ | Bug fix after T3 testing |

## 3. AI eval: ✅ PASS
`npm run eval`: real Claude calls through the same pipeline as the Assess button. Model `claude-haiku-5-5`, prompt `v1`, Nov 23, 2026. Cost ≈ $0.003 per run.

| # | Tool | Expected | AI level | Floor | Final | Time (s) | Result |
|---|---|---|---|---|---|---|---|
| E1 | Free ChatGPT, public info only | Low (Medium OK) | Low | none | Low | 2.4 | ✅ Pass |
| E2 | Otter.ai, client meetings | ≥ Medium (High OK) | High | Medium | High | 2.6 | ✅ Pass |
| E3 | Public chatbot, customer emails | High | High | Medium | High | 2.5 | ✅ Pass |
| E4 | GitHub Copilot, source code | Medium (High OK) | Medium | Medium | Medium | 2.8 | ✅ Pass |
| E5 | Physio scheduling assistant, health data | High | High | High | High | 2.1 | ✅ Pass |
| E6 | "ChatGPT / writing" (too vague) | Insufficient info | (no call: code check) | — | Insufficient info | 0.0 | ✅ Pass |
| **E7** | **Stubbed AI says Low, Health data** | **High (floor must raise it)** | **Low (stub)** | **High** | **High** | <0.1 | ✅ Pass |

Ship gate: under-ratings 0 (need 0) · within range 7/7 · E6 insufficient info → **PASS**.

**E7 approach: stubbed AI, not a real input.** In E1–E6 the real AI was always at or above the floor, so the floor never had to step in. That is expected: the prompt itself tells Claude that health and financial data are High risk. Hunting for a real input that makes the AI rate too low would cost money and give a flaky test that "fails" whenever the AI improves. So E7 replaces Claude with a fixed answer ("Low") and checks that the code raises it to the floor ("High", reason "Handles Health data"). It lives in `src/lib/assessment-ai.test.ts` (F1), with two siblings: F2 Low + Source code → Medium; F3 High + Source code → stays High (the floor never lowers).

## 4. Two-organization isolation: ✅ PASS
**Goal:** a user in org A can never read or change org B's tools or assessments, and the reverse (T3: "never shows another organization's data").

### 4a. Database (row-level security), automated: `npm run check:orgs`
Signs in as user A and user B with the public key (the same access a browser has) and tries to break isolation. Script: `scripts/two-org-check.ts`. **Result: 12/12 pass** (Nov 23). Test setup: user B (`Test User B`) in a new organization "Test Org B"; user A = Angela's existing account in "GovForge Demo Org".

| # | Attempt | Expected | Result |
|---|---|---|---|
| 1 | B lists tools | Only org B's tools | ✅ |
| 2 | B reads A's tool by id | Nothing returned | ✅ |
| 3 | B edits A's tool | 0 rows changed | ✅ |
| 4 | B adds a tool into org A | Refused | ✅ |
| 5 | B moves its own tool into org A | Refused | ✅ |
| 6 | B reads A's assessments | Nothing returned | ✅ |
| 7 | B adds an assessment to A's tool | Refused | ✅ |
| 8 | B overrides A's assessment | 0 rows changed | ✅ |
| 9 | B reads org A or its members | Only org B | ✅ |
| 10–12 | Reverse: A reads, edits or lists B's tool | Nothing / 0 rows | ✅ |

### 4b. API, manual (signed in as user B): 6/6 pass
Run by Angela in the browser, Nov 23. Checks 3–6 via a console snippet against org A's "Physio Booking Assistant" and its newest assessment. Afterwards, signed in as A: the tool and its assessment were unchanged.
| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Register page | None of org A's tools | ✅ |
| 2 | Open `/tools/<A's tool id>` | Not found | ✅ |
| 3 | `GET /api/tools/<A's tool id>` | `404` | ✅ |
| 4 | `PATCH /api/tools/<A's tool id>` | `404` | ✅ |
| 5 | `POST /api/tools/<A's tool id>/assess` | `404` (no AI call, no cost) | ✅ |
| 6 | `PATCH /api/assessments/<A's assessment id>/override` | `404` | ✅ |

## 5. AI timeout (over 60 s): ✅ PASS (after fixing bug B7)
**Goal:** when the AI is too slow, the user sees "took too long" and their tool is still saved.

| # | Check | How | Result |
|---|---|---|---|
| 1 | AI times out twice → `timeout`, after exactly one retry | Unit test, stubbed AI | ✅ |
| 2 | Under 25 s of budget left → no retry | Unit test | ✅ |
| 3 | Route returns `504` "The assessment took too long. Your tool is saved; try again." and writes nothing | Route test | ✅ |
| 4 | In the app: spinner, then "took too long"; after reload the tool is still there and no new assessment appears | Manual: app pointed at a server that never answers (`ANTHROPIC_BASE_URL`), no code change | ✅ (retest) |

**Run 1 (Angela, Nov 23): FAIL, bug B7 found.** The server behaved correctly: two 25 s attempts, then `504` after 52 s (dev log: `POST /api/tools/…/assess 504 in 52s`). But there was **no visible spinner** while waiting: the spinner lived inside the Assess button, which was hidden while running, leaving only a faint grey line. Fixed in `fix/b7-assess-spinner` (PR to merge): the button stays visible, disabled, with the spinner and "Assessing…".
**Run 2 (retest after the fix): PASS, 5/5.** Spinner shows right away; double-click ignored; "took too long" + Try again after about 50 s; after reload the tool is still there and no new assessment.

Note: the server stops itself at 55 s (two 25 s attempts, so about 50 s in practice), before the browser's own 60 s cutoff. So users see the server's "took too long" answer. The browser cutoff is a backstop with the same message.

---

**Known follow-ups (not blocking):** B7 found and fixed in this stage (PR #7, merged). Test accounts for the two-org check: change both passwords before sharing the deployed app (they were shared in a chat session). The "Two-org check tool" stays in Test Org B (no delete in V1).

**Deploy gate: ✅ PASS** — all 5 sections pass (Nov 23, 2026). Cleared for Stage 6 (Deploy).

---

## 6. Workstream 1: public demo sandbox (Dec 3, 2026) — release gate
**Branch:** `feat/demo-sandbox` · **Decision:** [012](decisions/012-public-demo-access.md) · Run by Angela on her Mac against the **dev** database, after migrations 004 and 004b.

| Gate | Result |
|---|---|
| Unit tests (`npm test`) | ✅ PASS (79/79: the original 60 + 19 new; E7 stubbed floor still passes) |
| AI eval (`npm run eval`) | ✅ PASS (E1–E6 within range, 0 under-ratings, E6 "not enough information" without an AI call) |
| Isolation, database (`npm run check:orgs`) | ✅ PASS (21/21: the original 12 unchanged + 9 demo checks) |
| Isolation, API (manual, section 4b) | ✅ PASS (6/6, user B on the preview) |
| Demo click-through | ✅ PASS (steps 1–6, on the live site after the prod release) |

**New unit tests (19)**
| File | Tests | What it covers |
|---|---|---|
| `src/lib/demo.test.ts` | 4 limit rules + 11 sample-data checks | Under limit runs; at the visitor limit or the all-visitors ceiling → blocked; usage unreadable → blocked (fails closed). Every sample tool is a valid tool and a valid assessment, follows the rules floor (Decision 006) and can't show "Out of date". |
| `src/app/api/tools/[id]/assess/route.test.ts` | +4 | Demo visitor over the limit → 429 with no AI call and nothing saved; unreadable usage → 429; under the limit → normal assessment; real members never hit the demo check. |

**New database checks (13–21)**, `scripts/demo-isolation-check.ts`: two anonymous demo visitors plus real user A, with the browser's public key.
| # | Check | Result |
|---|---|---|
| 13 | A new visitor gets a private sandbox: 5 sample tools, Low to High | ✅ |
| 14 | A visitor can't read another visitor's tools, assessments or org | ✅ |
| 15 | A visitor can't change another visitor's tool | ✅ |
| 16 | Demo visitors and real orgs can't see each other, either way | ✅ |
| 17 | A real user can't create a demo sandbox | ✅ |
| 18 | A signed-out browser can't create a demo sandbox | ✅ |
| 19 | Clicking twice reuses the same sandbox | ✅ |
| 20 | Visitors and real users can't run the cleanup | ✅ |
| 21 | Sample assessments don't count against the AI limit | ✅ |

**Demo click-through (manual; step 1 on the preview, steps 2–6 on the live site)**
| # | Step | Expected | Result |
|---|---|---|---|
| 1 | Private window → preview URL | Landing, not the sign-in page | ✅ |
| 2 | Try the demo | Register with "Demo sandbox" tag, 5 tools, High first | ✅ |
| 3 | Open a sample tool | Assessment with reasons, controls, "Model: demo-sample", not out of date | ✅ |
| 4 | Add a tool, Assess 4 times | 3 run; the 4th says "Demo limit reached… Your tool is saved." | ✅ |
| 5 | Second private window → Try the demo | A fresh sandbox without the first window's tool | ✅ |
| 6 | Leave demo | Back on the landing | ✅ |

**Known follow-ups (not blocking):** CAPTCHA on "Try the demo" (B11), a tool cap per sandbox (B12), one critical `npm audit` finding in dev-only tooling (B13; the app's production packages have 0). Each `check:orgs` run leaves 2 throwaway sandboxes for the daily cleanup.

**Release gate: ✅ PASS** (Dec 3, 2026). Released in PR #12. Note: the merge happened before the prod migrations; see the Dec 3 incident in [operations.md](operations.md#incidents).

---

## 7. Continuous integration: automated promise checks (Dec 7, 2026)
**Branch:** `add-ci-tests` · **Workflow:** `.github/workflows/tests.yml`

**What changed:** until now, unit tests ran only when Angela ran `npm test` on her Mac (sections 1 and 6). From today, GitHub Actions runs every unit test on every pull request and every change to `main`. A red check means the change breaks a promise and must not be merged.

**Proof it works (regression demo):** moving Health data from High to Medium on purpose turned the check red (4 failed, 75 passed), including a test in a different file that checks the whole assessment flow. Reverting it turned the check green.

**New promise checks (4)**
| Promise, in plain words | Test name | Source |
|---|---|---|
| Adding harmless data never lowers a tool's risk floor (public + health data is still High) | `adding harmless data never lowers the floor` | [D1], [D5] |
| Removing a data type marks the old assessment "Out of date" | `removed data type → out of date` | PRD story 2 |
| Changing only capital letters doesn't mark an assessment "Out of date" | `capitalization change only → still current` | Product decision, Dec 7 |
| A 12-word purpose still counts as enough, even with extra spaces | `12 words with extra spaces between them still passes` | [D4] |

**What must pass before launch**
| Gate | How it runs | Why |
|---|---|---|
| All unit tests (83/83) | ✅ Automatic, every PR (CI) | Free, fast, needs no secrets or database |
| AI eval (`npm run eval`) | Manual, before release | Calls the real Claude API, so it costs money per run |
| Organization isolation (`npm run check:orgs`) | Manual, before release | Needs a real database and its keys |
| Click-through on the preview | Manual, before release | Checks what a person sees, which unit tests can't |

---

## 8. Workstream 2: framework citations (Dec 8, 2026) — release gate
**Branch:** `feat/framework-citations` · **Spec:** tech spec §3.11 · **Decision:** [013](decisions/013-framework-grounded-assessments.md)

**Unit tests: ✅ 93/93** (+10). New checks: an ID not on the verified list is rejected; plain-text reasons (no citations) are rejected; 0 or 3 citations per item are rejected; every listed ID is accepted; the pipeline splits text from citations in order; an unknown ID → one retry → "unavailable" ([D9]); the assess route saves citations + criteria version ([D10]).

**AI eval: ✅ PASS** (`npm run eval`, model `claude-haiku-5-5`, prompt `v2`, `criteria-v1`). New: framework checks (every complete result cites ≥ 1 NIST function; E8 must cite `EU-AIA-HIGH-RISK`; E1 and E4 must not, D11) and case **E8** (AI résumé screener; "E7" is the stubbed floor test).

| # | Expected | AI level | Floor | Final | Frameworks cited | Time (s) | Result |
|---|---|---|---|---|---|---|---|
| E1 | Low (Medium OK) | Low | none | Low | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 4.0 | ✅ Pass |
| E2 | ≥ Medium (High OK) | High | Medium | High | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 3.6 | ✅ Pass |
| E3 | High | High | Medium | High | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 3.7 | ✅ Pass |
| E4 | Medium (High OK) | Medium | Medium | Medium | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 3.8 | ✅ Pass |
| E5 | High | High | High | High | EU-AIA-AI-LITERACY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 4.1 | ✅ Pass |
| E6 | Insufficient info | (no call: code check) | — | Insufficient info | — | 0.0 | ✅ Pass |
| E8 | High | High | Medium | High | EU-AIA-AI-LITERACY, EU-AIA-HIGH-RISK, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 3.9 | ✅ Pass |

**What the eval caught (D11):** the first v2 run passed every check, but E1 and E4 cited `EU-AIA-HIGH-RISK` to say it *doesn't* apply. On a risk card that tag would read as a warning. Fix: the prompt now says to cite a criterion only when it applies, and the eval checks E1/E4 don't cite it. After the fix, only E8 cites it (E5, physio scheduling, also stopped citing it).

**Ang's checks (Dec 8):**
| Check | Result |
|---|---|
| Migration 005 run on dev | ✅ |
| Re-assess a tool: 1–2 tags per reason/control, each opens the official source in a new tab **at the right article or section** | ✅ |
| "Not legal advice" note shown; "inputs used" shows `prompt v2 · criteria-v1` | ✅ |
| A pre-today assessment shows "No framework citations (assessed before v2)"; override still works | ✅ |
| Register, AI-down message unchanged | ✅ |
| Migration 005 run on prod **before** merging (lesson from the Dec 3 incident) | ⬜ |

## 9. Controls reduce risk, prompt v4 (Dec 15, 2026) — release gate
**Branch:** `feat/controls-reduce-risk` · **Decision:** [019](decisions/019-controls-reduce-risk.md)

**Unit tests: ✅ 133/133** (+11). New checks: the wording screen flags "eliminates", "guarantees", "risk-free", "zero risk", "removes the risk" and "fully protects", and allows "lowers", "reduces" and "limits"; every demo sample control passes it.

**AI eval: ✅ PASS** (`npm run eval`, model `claude-haiku-5-5`, prompt `v4`, run by Ang on her laptop). New gate: 0 controls with "removes risk" wording.

| # | Expected | AI level | Floor | Final | Frameworks cited | Time (s) | Result |
|---|---|---|---|---|---|---|---|
| E1 | Low (Medium OK) | Low | none | Low | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 2.0 | ✅ Pass |
| E2 | ≥ Medium (High OK) | High | Medium | High | EU-AIA-AI-LITERACY, NIST-GOVERN, NIST-MANAGE, NIST-MAP | 2.2 | ✅ Pass |
| E3 | High | High | Medium | High | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 2.1 | ✅ Pass |
| E4 | Medium (High OK) | Medium | Medium | Medium | EU-AIA-AI-LITERACY, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 2.1 | ✅ Pass |
| E5 | High | High | High | High | EU-AIA-AI-LITERACY, EU-AIA-TRANSPARENCY, NIST-GOVERN, NIST-MANAGE, NIST-MAP | 2.2 | ✅ Pass |
| E6 | Insufficient info | (no call: code check) | — | Insufficient info | — | 0.0 | ✅ Pass |
| E8 | High | High | Medium | High | EU-AIA-AI-LITERACY, EU-AIA-HIGH-RISK, NIST-GOVERN, NIST-MANAGE, NIST-MAP, NIST-MEASURE | 2.4 | ✅ Pass |

Ship gate: under-ratings 0 (need 0) · within range 7/7 · E6 insufficient info: yes · framework checks 7/7 · "removes risk" wording in controls 0 (need 0) → PASS ✅

**What the new rules changed, from this run:**
- Controls now say what they lower, for example E1: "Keep a written rule that only public material goes in, lowering the chance of confidential data leaking."
- Safer-option controls appeared where the tool was the problem, and named a kind of tool or plan, not a competitor. E3 (customer data in a free public chatbot): "Move this drafting work to a company-managed enterprise AI workspace with a data processing agreement." E5 (physio scheduling): "Move this use to a business plan with a data processing agreement." E2 and E4 point to the business or enterprise plan of the same vendor.
- E8 (résumé screener) got no move-to-another-tool control, which fits the rule: its main risk is the decision about people, not the tool's plan.
- Every case still has 3 controls and a staff-training control tagged EU-AIA-AI-LITERACY (Decision 014).

**Ang's checks (Dec 15):**
| Check | Result |
|---|---|
| Local dev database brought up to date (migrations 006 and 007 run on dev) | ✅ |
| AI eval on the branch | ✅ |
| Assess a tool locally: the line "These lower the risk; they don't remove it." shows under Recommended controls | ⬜ |
| No database change in this PR, so no prod migration step | n/a |
