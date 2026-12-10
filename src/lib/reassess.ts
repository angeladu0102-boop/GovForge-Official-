// Decision 017: one-time re-assessment of results saved before framework tags existed (before Dec 8).
// Pure planning logic, kept apart from the script (scripts/reassess-untagged.ts) so it can be unit-tested.
// Decides WHICH tools to re-assess; the script does the AI calls and saves.

/** The columns the plan needs from each assessment row. */
export type PlanRow = {
  id: string;
  tool_id: string;
  org_id: string;
  status: "complete" | "insufficient_info";
  citations: unknown | null;
  override_level: string | null;
  model: string | null;
  created_by: string;
  created_at: string;
};

export type SkipReason = "reviewer override";

export type ReassessPlan = {
  /** Newest result per tool is complete but untagged: re-assess these. */
  reassess: PlanRow[];
  /** Untagged, but re-assessing would hide a person's decision: left for the owner. */
  skipped: { row: PlanRow; reason: SkipReason }[];
  /** Tools whose newest result is already tagged, or is "Not enough information" (no items to tag). */
  alreadyCurrent: number;
};

/**
 * Only each tool's NEWEST result matters: that is what the app shows (migration 003, "current assessment").
 * Older rows are history and are never touched (Decision 015).
 */
export function planReassessment(rows: readonly PlanRow[], demoOrgIds: ReadonlySet<string>): ReassessPlan {
  const newest = new Map<string, PlanRow>();
  for (const row of rows) {
    if (demoOrgIds.has(row.org_id)) continue; // demo sandboxes use pre-written samples (Decision 015 D2)
    const seen = newest.get(row.tool_id);
    if (!seen || row.created_at > seen.created_at) newest.set(row.tool_id, row);
  }

  const plan: ReassessPlan = { reassess: [], skipped: [], alreadyCurrent: 0 };
  for (const row of [...newest.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const untagged = row.status === "complete" && row.citations == null && row.model !== "demo-sample";
    if (!untagged) plan.alreadyCurrent += 1;
    else if (row.override_level) plan.skipped.push({ row, reason: "reviewer override" });
    else plan.reassess.push(row);
  }
  return plan;
}

/** Rough AI cost for the dry run, from the eval's measured ≈ $0.003 per assessment (scripts/eval-assessment.ts). */
export const COST_PER_ASSESSMENT_USD = 0.003;

/** The project ref from a Supabase URL (https://<ref>.supabase.co), used to confirm which database gets written. */
export function projectRef(supabaseUrl: string): string {
  return new URL(supabaseUrl).hostname.split(".")[0];
}
