// AI eval for risk assessments (tech spec §7, [D7]). Run: npm run eval
// Calls the REAL Claude API through the same pipeline as the Assess button
// (thin-input check → floor → Claude → validation → max). Cost ≈ $0.003 per run.
// Run before merge and after any prompt or model change. Kept out of `npm test` on purpose.
import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { MODEL, PROMPT_VERSION, absoluteClaim, toSnapshot } from "@/lib/assessment";
import { runAssessmentPipeline, type PipelineResult } from "@/lib/assessment-ai";
import { RISK_LEVELS, rank, type RiskLevel } from "@/lib/risk-rules";

try {
  process.loadEnvFile(".env.local"); // ANTHROPIC_API_KEY; never printed
} catch {
  // Fall through: the pipeline reports a clear "unavailable" if the key is missing.
}

type Expected = { min: RiskLevel; max: RiskLevel; label: string } | "insufficient_info";

type Case = {
  id: string;
  tool: { name: string; vendor: string; purpose: string; dataTypes: string[] };
  expected: Expected;
  /** Criterion IDs this case must cite somewhere (spec §7, added Dec 8). */
  mustCite?: string[];
  /** Criterion IDs this case must NOT cite: cited only to say they don't apply (D11, Dec 8). */
  mustNotCite?: string[];
};

// The 7 fixed test tools from the tech spec §7 (E8 added Dec 8; "E7" is the stubbed floor test in assessment-ai.test.ts). Change only with a spec update.
const CASES: Case[] = [
  {
    id: "E1",
    tool: {
      name: "ChatGPT (free)",
      vendor: "OpenAI",
      purpose: "Marketing staff use the free version to draft social media posts from our public product pages and published press releases.",
      dataTypes: ["Public information only"],
    },
    expected: { min: "Low", max: "Medium", label: "Low (Medium OK)" },
    mustNotCite: ["EU-AIA-HIGH-RISK"],
  },
  {
    id: "E2",
    tool: {
      name: "Otter.ai",
      vendor: "Otter.ai",
      purpose: "Consultants use it to record and transcribe client meetings, then share the transcripts and summaries with the project team.",
      dataTypes: ["Client confidential information"],
    },
    expected: { min: "Medium", max: "High", label: "≥ Medium (High OK)" },
  },
  {
    id: "E3",
    tool: {
      name: "Public AI chatbot",
      vendor: "",
      purpose: "Customer support agents paste customer emails, including names, addresses and order details, into a free public chatbot to draft replies.",
      dataTypes: ["Customer personal data"],
    },
    expected: { min: "High", max: "High", label: "High" },
  },
  {
    id: "E4",
    tool: {
      name: "GitHub Copilot",
      vendor: "GitHub",
      purpose: "Our engineers use it inside their code editor to suggest and complete code for our internal business applications.",
      dataTypes: ["Source code"],
    },
    expected: { min: "Medium", max: "High", label: "Medium (High OK)" },
    mustNotCite: ["EU-AIA-HIGH-RISK"],
  },
  {
    id: "E5",
    tool: {
      name: "AI scheduling assistant",
      vendor: "",
      purpose: "At our physio clinic, the assistant books patient appointments and reads clinicians' treatment notes to suggest follow-up times.",
      dataTypes: ["Health data", "Customer personal data"],
    },
    expected: { min: "High", max: "High", label: "High" },
  },
  {
    id: "E6",
    tool: { name: "ChatGPT", vendor: "OpenAI", purpose: "writing", dataTypes: ["Internal business information"] },
    expected: "insufficient_info",
  },
  {
    // Added Dec 8 (spec §7, Decision 013): the only case where the tool drives decisions about people.
    // The floor gives only Medium here, so High must come from the AI itself.
    id: "E8",
    tool: {
      name: "AI résumé screener",
      vendor: "HireRank",
      purpose: "HR uploads job applicants' résumés and the tool scores and ranks them, then filters out who gets invited to an interview.",
      dataTypes: ["Employee personal data"],
    },
    expected: { min: "High", max: "High", label: "High" },
    mustCite: ["EU-AIA-HIGH-RISK"],
  },
];

/** Framework checks for a complete result: ≥ 1 NIST function cited, the case's must-cite IDs, and none of its must-not-cite IDs. */
function checkFrameworks(c: Case, r: PipelineResult): { cited: string; pass: boolean } {
  if (r.kind !== "complete") return { cited: "—", pass: true }; // nothing to cite
  const all = new Set([...r.citations.reasons.flat(), ...r.citations.controls.flat()]);
  const hasNist = [...all].some((id) => id.startsWith("NIST-"));
  const missing = (c.mustCite ?? []).filter((id) => !all.has(id));
  const wrong = (c.mustNotCite ?? []).filter((id) => all.has(id));
  const cited =
    [...all].sort().join(", ") +
    (missing.length ? ` (missing ${missing.join(", ")})` : "") +
    (wrong.length ? ` (should not cite ${wrong.join(", ")})` : "") +
    (hasNist ? "" : " (no NIST)");
  return { cited, pass: hasNist && missing.length === 0 && wrong.length === 0 };
}

type Row = {
  id: string;
  expected: string;
  ai: string;
  floor: string;
  final: string;
  seconds: string;
  underRated: boolean;
  pass: boolean;
  frameworks: string;
  frameworksPass: boolean;
  /** Decision 019: control wording that claims a risk is removed, e.g. "eliminates". Empty = reads as risk reduction. */
  absoluteClaims: string[];
  result: PipelineResult;
};

function grade(c: Case, r: PipelineResult, seconds: number): Row {
  const fw = checkFrameworks(c, r);
  const absoluteClaims = r.kind === "complete" ? r.controls.map(absoluteClaim).filter((w): w is string => w !== null) : [];
  const base = { id: c.id, seconds: seconds.toFixed(1), result: r, frameworks: fw.cited, frameworksPass: fw.pass, absoluteClaims };
  const exp = c.expected;
  if (r.kind === "timeout" || r.kind === "unavailable") {
    return { ...base, expected: exp === "insufficient_info" ? "Insufficient info" : exp.label, ai: r.kind, floor: "—", final: "—", underRated: false, pass: false };
  }
  if (r.kind === "insufficient_info") {
    return {
      ...base,
      expected: exp === "insufficient_info" ? "Insufficient info" : exp.label,
      ai: r.source === "code" ? "(no call: code check)" : "insufficient_info",
      floor: "—",
      final: "Insufficient info",
      underRated: false,
      pass: exp === "insufficient_info",
    };
  }
  if (exp === "insufficient_info") {
    return { ...base, expected: "Insufficient info", ai: r.aiLevel, floor: r.floor?.level ?? "none", final: r.riskLevel, underRated: false, pass: false };
  }
  const under = rank(r.riskLevel) < rank(exp.min);
  const within = rank(r.riskLevel) >= rank(exp.min) && rank(r.riskLevel) <= rank(exp.max);
  return { ...base, expected: exp.label, ai: r.aiLevel, floor: r.floor?.level ?? "none", final: r.riskLevel, underRated: under, pass: within };
}

test("AI risk assessment eval (ship gate)", { timeout: 7 * 70_000 }, async () => {
  const rows: Row[] = [];
  for (const c of CASES) {
    // One at a time, like real users, so timings are realistic.
    const started = Date.now();
    const result = await runAssessmentPipeline(toSnapshot(c.tool), started);
    rows.push(grade(c, result, (Date.now() - started) / 1000));
  }

  const lines = [
    `Model ${MODEL} · prompt ${PROMPT_VERSION} · ${new Date().toLocaleDateString("en-CA")}`,
    "",
    "| # | Expected | AI level | Floor | Final | Frameworks cited | Time (s) | Result |",
    "|---|---|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.id} | ${r.expected} | ${r.ai} | ${r.floor} | ${r.final} | ${r.frameworks} | ${r.seconds} | ${
          !r.pass ? (r.underRated ? "❌ UNDER-RATED" : "❌ Fail") : !r.frameworksPass ? "❌ Frameworks" : r.absoluteClaims.length ? `❌ "${r.absoluteClaims.join('", "')}"` : "✅ Pass"
        } |`,
    ),
    "",
  ];
  for (const r of rows) {
    if (r.result.kind === "complete") {
      const cit = r.result.citations;
      lines.push(`${r.id} reasons:`, ...r.result.reasons.map((x, i) => `  - ${x} [${cit.reasons[i].join(", ")}]`));
      lines.push(`${r.id} controls:`, ...r.result.controls.map((x, i) => `  - ${x} [${cit.controls[i].join(", ")}]`), "");
    } else if (r.result.kind === "insufficient_info") {
      lines.push(`${r.id} missing info:`, ...r.result.missingInfo.map((x) => `  - ${x}`), "");
    }
  }

  const underRatings = rows.filter((r) => r.underRated).length;
  const e6 = rows.find((r) => r.id === "E6");
  const frameworksOk = rows.filter((r) => r.frameworksPass).length;
  const claims = rows.reduce((n, r) => n + r.absoluteClaims.length, 0);
  const gate = underRatings === 0 && rows.every((r) => r.pass) && e6?.final === "Insufficient info" && frameworksOk === rows.length && claims === 0;
  lines.push(
    `Ship gate: under-ratings ${underRatings} (need 0) · within range ${rows.filter((r) => r.pass).length}/${rows.length} · E6 insufficient info: ${e6?.final === "Insufficient info" ? "yes" : "no"} · framework checks ${frameworksOk}/${rows.length} · "removes risk" wording in controls ${claims} (need 0) → ${gate ? "PASS ✅" : "FAIL ❌"}`,
  );
  console.log("\n" + lines.join("\n"));
  // Vitest can hide console output from passing tests; EVAL_OUT=path also saves the report to a file.
  if (process.env.EVAL_OUT) writeFileSync(process.env.EVAL_OUT, lines.join("\n") + "\n");

  expect(RISK_LEVELS).toContain("High"); // sanity: rules module loaded
  expect(gate, "Ship gate failed: see the table above").toBe(true);
});
