// Shared rules for AI risk assessments: used by the API (server) and the panel (browser).
// Full design: docs/tech-spec-ai-assessment.md. No secrets or AI calls in this file.
import { z } from "zod";
import { RISK_LEVELS, type RiskLevel } from "@/lib/risk-rules";
import { CRITERIA_IDS } from "@/lib/frameworks/criteria-v1";
import { DEMO_SAMPLE_MODEL, findDemoSample } from "@/lib/demo-samples";

/** Model and prompt version are saved on every row, so a change is traceable (spec 3.4). */
export const MODEL = "claude-haiku-5-5";
export const PROMPT_VERSION = "v4"; // v2 (Dec 8): framework citations, spec §3.11; v3 (Dec 10): 3 short reasons and 3 short controls, Decision 014; v4 (Dec 15): controls reduce risk, Decision 019

// ---------------------------------------------------------------------------
// [D4] Thin-input check: code stops before calling the AI (no cost) when the
// purpose is too short to assess. The AI can also flag vague-but-long input.
// ---------------------------------------------------------------------------
export const MIN_PURPOSE_WORDS = 12;

export const THIN_INPUT_MISSING_INFO = [
  "What the tool is used for: the task or workflow, in a sentence or two",
  "Who uses it: which team or role",
  "What goes into it: the kind of information people type or upload",
];

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Returns what to add if the purpose is too thin to assess; null if it's enough. */
export function thinInputCheck(purpose: string): string[] | null {
  return wordCount(purpose) < MIN_PURPOSE_WORDS ? THIN_INPUT_MISSING_INFO : null;
}

// ---------------------------------------------------------------------------
// AI output schema (spec 3.4). The schema in code is the final authority, not
// the model: anything else ("Moderate", 2 reasons, extra fields) is invalid.
// ---------------------------------------------------------------------------
const item = z.string().trim().min(1).max(200);

// [D8]/[D9] Each reason and control cites 1–2 IDs from the verified list; any other ID is invalid.
const citedItem = z.strictObject({
  text: item,
  criteria: z.array(z.enum(CRITERIA_IDS)).min(1).max(2),
});
// [D14] The panel shows exactly 3 of each, numbered, so a reviewer can point to "control 2".
// The prompt asks for exactly 3, most important first. If the model still sends 4 or 5, keep
// the first 3 instead of failing the whole assessment (a retry costs time and money).
export const ITEMS_SHOWN = 3;
const citedTop3 = z.array(citedItem).min(ITEMS_SHOWN).max(5).transform((list) => list.slice(0, ITEMS_SHOWN));

export const aiOutputSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("complete"),
    risk_level: z.enum(RISK_LEVELS),
    reasons: citedTop3,
    controls: citedTop3,
    missing_info: z.array(z.string()).max(0).optional(), // tolerated only if empty
  }),
  z.strictObject({
    status: z.literal("insufficient_info"),
    missing_info: z.array(item).min(1).max(5),
    // No risk_level, reasons or controls allowed: never a guessed level.
  }),
]);

export type AiOutput = z.infer<typeof aiOutputSchema>;

/** [D10] Citations stored next to reasons/controls, same order. null = assessed before v2. */
export type Citations = { reasons: string[][]; controls: string[][] };

// ---------------------------------------------------------------------------
// Decision 019: a control lowers risk; it never removes it. Words that claim a control
// removes, guarantees against or ends a risk are checked by the eval (ship gate) and by
// unit tests on the demo samples. Not a hard validation: failing a whole assessment over
// one word would cost a retry, so the eval catches it before a prompt change ships.
// ---------------------------------------------------------------------------
const ABSOLUTE_CLAIM = /\b(eliminat\w*|guarantee\w*|risk[- ]free|zero risk|no risk|fully (?:protect|secure|safe)\w*|completely (?:protect|secure|safe|remov)\w*|prevents? all|removes? (?:the|all|any) risk\w*)\b/i;

/** The words in a control that claim it removes a risk, or null if it reads as risk reduction. */
export function absoluteClaim(text: string): string | null {
  return text.match(ABSOLUTE_CLAIM)?.[0] ?? null;
}

// ---------------------------------------------------------------------------
// [D2] Inputs snapshot and "Out of date": any input sent to the AI changed.
// ---------------------------------------------------------------------------
export type InputsSnapshot = {
  name: string;
  vendor: string;
  purpose: string;
  dataTypes: string[];
};

/** The exact tool details sent to the AI, normalized so comparisons are fair. */
export function toSnapshot(tool: { name: string; vendor: string | null; purpose: string; dataTypes: readonly string[] }): InputsSnapshot {
  return {
    name: tool.name.trim(),
    vendor: (tool.vendor ?? "").trim(),
    purpose: tool.purpose.trim(),
    dataTypes: [...tool.dataTypes].sort(),
  };
}

/** True when the tool's current name, vendor, purpose or data types differ from what was assessed. */
export function isOutOfDate(
  tool: { name: string; vendor: string | null; purpose: string; dataTypes: readonly string[] },
  snapshot: InputsSnapshot,
): boolean {
  const now = toSnapshot(tool);
  const then = toSnapshot(snapshot);
    const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase(); // capitals don't change meaning
  return (
    !same(now.name, then.name) ||
    !same(now.vendor, then.vendor) ||
    !same(now.purpose, then.purpose) ||
    now.dataTypes.join("|") !== then.dataTypes.join("|")
  );
}

// ---------------------------------------------------------------------------
// Reviewer override input (spec 3.7). Reason ≥ 10 characters (also a DB check).
// ---------------------------------------------------------------------------
export const overrideInputSchema = z.object({
  level: z.enum(RISK_LEVELS, { error: "Choose Low, Medium or High" }),
  reason: z
    .string({ error: "Give a reason" })
    .trim()
    .min(10, "Give a reason of at least 10 characters")
    .max(1000, "Keep the reason under 1,000 characters"),
});

export type OverrideInput = z.infer<typeof overrideInputSchema>;

// ---------------------------------------------------------------------------
// The shape the API sends back for one assessment.
// ---------------------------------------------------------------------------
export type Assessment = {
  id: string;
  toolId: string;
  status: "complete" | "insufficient_info";
  aiLevel: RiskLevel | null;
  floorLevel: RiskLevel | null;
  floorReason: string | null;
  riskLevel: RiskLevel | null; // final = max(floor, AI)
  reasons: string[];
  controls: string[];
  citations: Citations | null; // [D10] null = assessed before v2
  criteriaVersion: string | null;
  missingInfo: string[];
  inputsSnapshot: InputsSnapshot;
  model: string | null;
  promptVersion: string | null;
  durationMs: number | null;
  createdByName: string;
  createdAt: string;
  override: null | {
    level: RiskLevel;
    reason: string;
    byName: string;
    at: string;
  };
};

/** The level people should act on: the reviewer's override if there is one. */
export function effectiveLevel(a: Assessment): RiskLevel | null {
  return a.override?.level ?? a.riskLevel;
}

type NameJoin = { display_name: string } | { display_name: string }[] | null;

export type AssessmentRow = {
  id: string;
  tool_id: string;
  status: "complete" | "insufficient_info";
  ai_level: RiskLevel | null;
  floor_level: RiskLevel | null;
  floor_reason: string | null;
  risk_level: RiskLevel | null;
  reasons: string[] | null;
  controls: string[] | null;
  citations: Citations | null;
  criteria_version: string | null;
  missing_info: string[] | null;
  inputs_snapshot: InputsSnapshot;
  model: string | null;
  prompt_version: string | null;
  duration_ms: number | null;
  created_at: string;
  override_level: RiskLevel | null;
  override_reason: string | null;
  overridden_at: string | null;
  creator: NameJoin;
  overrider: NameJoin;
};

export const ASSESSMENT_COLUMNS =
  "id, tool_id, status, ai_level, floor_level, floor_reason, risk_level, reasons, controls, citations, criteria_version, missing_info, " +
  "inputs_snapshot, model, prompt_version, duration_ms, created_at, override_level, override_reason, overridden_at, " +
  "creator:members!assessments_created_by_fkey(display_name), overrider:members!assessments_overridden_by_fkey(display_name)";

function nameOf(join: NameJoin): string {
  const one = Array.isArray(join) ? join[0] : join;
  return one?.display_name ?? "Unknown";
}

// ---------------------------------------------------------------------------
// [D15] Every result reads in the current format, however old the saved row is.
// The saved row is never changed; only what the app shows is normalized.
// ---------------------------------------------------------------------------
const TRAINING_CRITERION = "EU-AIA-AI-LITERACY";

type Shown = { reasons: string[]; controls: string[]; citations: Citations | null; criteriaVersion: string | null };

/** Index of the items to show: the first 3, but older 4–5 item results keep their staff-training control. */
function pickIndexes(count: number, citations: string[][] | undefined, keepTraining: boolean): number[] {
  const first = Array.from({ length: Math.min(count, ITEMS_SHOWN) }, (_, i) => i);
  if (!keepTraining || count <= ITEMS_SHOWN || !citations) return first;
  if (first.some((i) => citations[i]?.includes(TRAINING_CRITERION))) return first;
  const training = citations.findIndex((ids, i) => i >= ITEMS_SHOWN && ids.includes(TRAINING_CRITERION));
  return training === -1 ? first : [...first.slice(0, ITEMS_SHOWN - 1), training];
}

export function currentFormat(row: Pick<AssessmentRow, "model" | "reasons" | "controls" | "citations" | "criteria_version" | "inputs_snapshot">): Shown {
  // Pre-written demo samples always show today's sample text and tags (Decision 015 D2).
  const sample = row.model === DEMO_SAMPLE_MODEL ? findDemoSample(row.inputs_snapshot?.name ?? "") : undefined;
  if (sample) {
    return {
      reasons: sample.reasons.map((r) => r.text),
      controls: sample.controls.map((c) => c.text),
      citations: { reasons: sample.reasons.map((r) => r.criteria), controls: sample.controls.map((c) => c.criteria) },
      criteriaVersion: "criteria-v1",
    };
  }
  const reasons = row.reasons ?? [];
  const controls = row.controls ?? [];
  const r = pickIndexes(reasons.length, row.citations?.reasons, false);
  const c = pickIndexes(controls.length, row.citations?.controls, true);
  return {
    reasons: r.map((i) => reasons[i]),
    controls: c.map((i) => controls[i]),
    citations: row.citations
      ? { reasons: r.map((i) => row.citations!.reasons[i] ?? []), controls: c.map((i) => row.citations!.controls[i] ?? []) }
      : null,
    criteriaVersion: row.criteria_version,
  };
}

export function rowToAssessment(row: AssessmentRow): Assessment {
  const shown = currentFormat(row);
  return {
    id: row.id,
    toolId: row.tool_id,
    status: row.status,
    aiLevel: row.ai_level,
    floorLevel: row.floor_level,
    floorReason: row.floor_reason,
    riskLevel: row.risk_level,
    reasons: shown.reasons,
    controls: shown.controls,
    citations: shown.citations,
    criteriaVersion: shown.criteriaVersion,
    missingInfo: row.missing_info ?? [],
    inputsSnapshot: row.inputs_snapshot,
    model: row.model,
    promptVersion: row.prompt_version,
    durationMs: row.duration_ms,
    createdByName: nameOf(row.creator),
    createdAt: row.created_at,
    override:
      row.override_level && row.override_reason && row.overridden_at
        ? { level: row.override_level, reason: row.override_reason, byName: nameOf(row.overrider), at: row.overridden_at }
        : null,
  };
}
