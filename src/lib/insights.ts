// Register insights (Decision 018): calculated from the register on read, no database change.
// - Shadow AI: how many tools are in use without approval, or requested.
// - Override direction: do reviewers move AI levels up or down? Asymmetric algorithm aversion
//   (Basu, Dennis, Garimella & Han 2026) suggests people treat AI advice differently by direction.
// - Training priority by team: where AI-literacy training (EU AI Act Art. 4) should start.
//   Unapproved use means people rely on AI without guidance, so those teams come first.
import type { RegisterRow } from "@/lib/register";
import { rank } from "@/lib/risk-rules";

export type StatusCounts = { approved: number; inUseUnapproved: number; requested: number };

export function statusCounts(rows: readonly RegisterRow[]): StatusCounts {
  return {
    approved: rows.filter((r) => r.status === "approved").length,
    inUseUnapproved: rows.filter((r) => r.status === "in_use_unapproved").length,
    requested: rows.filter((r) => r.status === "requested").length,
  };
}

export type OverrideDirection = { up: number; down: number; assessed: number };

/** Current assessments only: an override that a newer assessment replaced no longer counts. */
export function overrideDirection(rows: readonly RegisterRow[]): OverrideDirection {
  let up = 0;
  let down = 0;
  let assessed = 0;
  for (const { risk } of rows) {
    if (risk.kind !== "assessed") continue;
    assessed++;
    if (!risk.overridden) continue;
    const diff = rank(risk.level) - rank(risk.ruleLevel);
    if (diff > 0) up++;
    else if (diff < 0) down++;
  }
  return { up, down, assessed };
}

export type TeamTraining = { team: string; tools: number; inUseUnapproved: number; high: number };

/** Teams with unapproved use or High-risk tools, most urgent first. Teams with neither are left out. */
export function trainingPriority(rows: readonly RegisterRow[]): TeamTraining[] {
  const byTeam = new Map<string, TeamTraining>();
  for (const r of rows) {
    const team = r.team?.trim() || "No team";
    const t = byTeam.get(team) ?? { team, tools: 0, inUseUnapproved: 0, high: 0 };
    t.tools++;
    if (r.status === "in_use_unapproved") t.inUseUnapproved++;
    if (r.risk.kind === "assessed" && r.risk.level === "High") t.high++;
    byTeam.set(team, t);
  }
  return [...byTeam.values()]
    .filter((t) => t.inUseUnapproved > 0 || t.high > 0)
    .sort((a, b) => b.inUseUnapproved - a.inUseUnapproved || b.high - a.high || a.team.localeCompare(b.team));
}
