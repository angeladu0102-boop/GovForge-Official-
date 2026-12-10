# GovForge

**See and manage the risk of the AI tools your organization uses.**

GovForge keeps one register of the AI tools people at a company use, and gives each tool a first-pass risk assessment in seconds: a Low, Medium or High risk level, the reasons behind it, and the controls to put in place. Every reason and control cites the EU AI Act or the NIST AI Risk Management Framework, and a human reviewer always has the final say.

**Live app:** https://govforge-app.vercel.app (click **Try the demo**, no account needed)

[![Tests](https://github.com/angeladu0102-boop/GovForge-Official-/actions/workflows/tests.yml/badge.svg)](https://github.com/angeladu0102-boop/GovForge-Official-/actions/workflows/tests.yml)

---

## Demo video

<!-- DEMO VIDEO: replace the line below with the YouTube link once it's recorded. -->
**Watch the walkthrough:** _video link coming soon_

---

## The problem

Companies are adopting AI tools faster than they can review them. Most small and mid-sized organizations don't have one list of the AI tools in use or of what data goes into them, so privacy and compliance risks go unmanaged. GovForge is built for the IT or operations lead who has to answer "which AI tools do we use, and are they safe?"

## Key features

- **AI tool register.** Every tool in one list with its team, owner, risk level and last assessment date, sorted High risk first.
- **AI risk assessment.** One click returns a risk level, 3 to 5 reasons and 3 to 5 recommended controls, based on the tool's purpose and the data it touches.
- **Grounded in real frameworks.** Reasons and controls cite the EU AI Act (high-risk uses, transparency, AI literacy under Article 4) and the four NIST AI RMF functions (Govern, Map, Measure, Manage), with links to the source.
- **Risk floors for sensitive data.** Health or financial data can never be rated below High, and personal, client or source code data never below Medium, whatever the AI says.
- **Human in the loop.** Every result is labeled as an AI draft. A reviewer can override the risk level, and the override needs a written reason that stays on record.
- **Built to fail safely.** Saving a tool never depends on the AI. If the AI is slow or down, the tool is still saved and the user is told to try again. Thin input gets "Not enough information" instead of a guessed level.
- **Private by design.** Each organization's data is isolated in the database with row-level security, and the Claude API is only ever called from the server.
- **Shadow AI made visible.** Each tool is Approved, In use but not approved, or Requested, with the need it meets in the user's words.
- **Review due.** High-risk tools come up for review after 90 days, Medium after 180, Low after a year.
- **Register insights.** How many tools are in use without approval, whether reviewers raise or lower AI levels, and which teams need AI-literacy training first.
- **Public demo sandbox.** Each visitor gets a private sandbox with 5 sample tools, capped live AI assessments, and automatic cleanup after 24 hours.

## Why each feature exists

Every feature traces back to a finding in information systems research or to a framework. Details and the interview questions each one should answer: [Decision 018](docs/decisions/018-research-grounded-governance-features.md).

| Feature | Grounded in | Finding |
|---|---|---|
| Register of tools | Papagiannidis, Mikalef & Conboy (2025), *JSIS* | Responsible AI governance is structural, relational and procedural practices; an inventory is the structural base |
| Shadow-AI status + need it meets | Jung & Winter (2025), *JAIS*; Kathuria et al. (2026), *ISR* | Organizations assess AI with vendor materials, but end users should be heard; employee-led AI projects outperform top-down ones |
| Reviewer override with a reason | Smith et al. (2026), *ISJ* | Human discretion in decisions is one of six practices that make public-sector AI use trusted |
| Override direction insight | Basu, Dennis, Garimella & Han (2026), *ISR* | Experts treat AI advice differently depending on its direction |
| Review due by risk | Papagiannidis et al. (2025); NIST AI RMF Manage | Governance must continue through monitoring and evaluation |
| Framework tags, AI-literacy training | EU AI Act Art. 4, 5, 6, 50; NIST AI RMF | Primary law and framework text, linked from each tag |
| "Not a penalty" wording for shadow AI | Wei, Zhang & Dong (2026), *ISR* | Positive feedback raises AI-policy compliance; negative feedback lowers it |

<details><summary>Full citations</summary>

- Basu, S., Dennis, A. R., Garimella, A., & Han, W. (2026). Asymmetric algorithm aversion. *Information Systems Research*. https://doi.org/10.1287/isre.2023.0635
- Jung, J. Y., & Winter, S. J. (2025). Policy for sociotechnical Gen AI assessment: Leveraging end users. *Journal of the Association for Information Systems, 26*(2). https://doi.org/10.17705/1jais.00934
- Kathuria, A., Karhade, P. P., Malik, O., Baruri, V. K. P., & Konsynski, B. R. (2026). AI governance and the decentralization of technology production: An investigation of AI-based IPA bots. *Information Systems Research, 37*(3), 1873–1894. https://doi.org/10.1287/isre.2023.0588
- Papagiannidis, E., Mikalef, P., & Conboy, K. (2025). Responsible artificial intelligence governance: A review and research framework. *Journal of Strategic Information Systems, 34*(2), 101885. https://doi.org/10.1016/j.jsis.2024.101885
- Smith, N., Gillespie, N., Rinta-Kahila, T., Lockey, S., Pool, J., & Curtis, C. (2026). How to demonstrate trustworthy use of AI in public services: A case study. *Information Systems Journal, 36*(6), 823–846. https://doi.org/10.1111/isj.70025
- Wei, S., Zhang, Y., & Dong, J. Q. (2026). Toward artificial intelligence compliance: Impacts and mechanisms of performance feedback. *Information Systems Research, 37*(2), 667–692. https://doi.org/10.1287/isre.2023.0580

</details>

## How it's built

| Layer | Technology |
|---|---|
| Frontend and API | Next.js (React, TypeScript), hosted on Vercel |
| Database and sign-in | Supabase (Postgres with row-level security, Supabase Auth) |
| AI | Claude API (Claude Haiku), structured JSON output validated with Zod |
| Testing | Vitest unit tests on every pull request, an AI eval suite, and organization isolation checks |

More detail: [Architecture](docs/architecture.md) · [Product spec (PRD)](docs/PRD.md) · [Tech spec: AI assessment](docs/tech-spec-ai-assessment.md) · [Decision log (17 decisions)](docs/decisions/README.md) · [Test results](docs/test-results.md) · [Build log](docs/BUILD_LOG.md)

## How it was made

I built GovForge as the product manager, directing Claude Code as my engineering team. I wrote the product spec and user stories, made each technical and product decision from a set of options, and recorded the reasoning in the [decision log](docs/decisions/). Every change went through a pull request with tests. The [build log](docs/BUILD_LOG.md) records what was built, what broke, and what I learned, stage by stage.

The product is v0.1. The problem and users are still assumptions until customer interviews are done, and the [PRD](docs/PRD.md) says so.

---

## Run it on your own computer

The quickest way to see GovForge is the [live demo](https://govforge-app.vercel.app). To run your own copy locally, follow these steps.

### What you need

- **Node.js 20.9 or newer** and **Git**. Check with `node -v` and `git --version`.
- **A free Supabase project** for the database and sign-in: [supabase.com](https://supabase.com)
- **A Claude API key** for the AI assessments: [console.anthropic.com](https://console.anthropic.com). Each assessment costs a fraction of a cent. Everything except the Assess button works without it.

### 1. Clone the repo and install

```bash
git clone https://github.com/angeladu0102-boop/GovForge-Official-.git
cd GovForge-Official-
npm install
```

### 2. Set up the database

In your Supabase project, open **SQL Editor**, then paste and run each file in `supabase/migrations/` **in this order**:

1. `001_organizations_members.sql`
2. `002_tools.sql`
3. `002b_tools_name_key.sql`
4. `003_assessments.sql`
5. `004_demo_sandbox.sql`
6. `005_assessment_citations.sql`
7. `006_demo_samples_cited.sql`
8. `007_tool_status_and_need.sql`

`004b_demo_purge_schedule.sql` is optional locally. It schedules the daily demo cleanup and needs the **pg_cron** extension turned on (Database → Extensions).

Then choose how you'll sign in:

- **Demo mode (easiest):** go to Authentication → Sign In / Providers and turn on **Allow anonymous sign-ins**. You'll use the **Try the demo** button.
- **Your own account:** go to Authentication → Users → **Add user**, tick **Auto Confirm User**, then run `001_organizations_members.sql` once more. That adds every existing user to your organization.

### 3. Add your keys

Copy the example file:

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in your own values. In Supabase, both values are under Project Settings → API.

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
ANTHROPIC_API_KEY=your-claude-api-key
```

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL. Only the base address, with no path after `.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon (publishable) key. Safe for the browser; row-level security protects the data |
| `ANTHROPIC_API_KEY` | Your Claude API key. Used only on the server, never sent to the browser |

`.env.local` is in `.gitignore`, so your keys are never committed. Never use the Supabase service role key here.

### 4. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then click **Try the demo** or sign in with the user you created.

### 5. Run the tests (optional)

```bash
npm test
```

The unit tests run offline with no keys and no cost. `npm run eval` runs the AI eval suite, which makes real Claude API calls (under a cent per run).

---

## What's next

- Customer interviews with IT, operations and compliance leads to test the core assumptions (0 of 12 done so far).
- A clear verdict (Go, Pilot or Kill) above each assessment, with the controls as its conditions.
- Assessment history per tool, filtering by risk level and team, and CSV export for auditors.

## Disclaimer

GovForge gives a first-pass view of risk to support a human review. It is not legal advice.
