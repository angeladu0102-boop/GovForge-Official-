// Review due (Decision 018): every assessed tool gets a next-review date, sooner for riskier tools.
// Procedural governance practice (Papagiannidis, Mikalef & Conboy 2025): monitoring and evaluation
// don't stop at approval. Also NIST AI RMF "Manage". Calculated on read, so no database column.
import type { RegisterRisk } from "@/lib/register";
import type { RiskLevel } from "@/lib/risk-rules";

export const REVIEW_DAYS: Record<RiskLevel, number> = { High: 90, Medium: 180, Low: 365 };
const DAY_MS = 24 * 60 * 60 * 1000;

export type ReviewDue = { dueAt: string; overdue: boolean; daysLeft: number };

/** Next review = last assessment + the interval for the level people act on (the override if any). */
export function reviewDue(risk: RegisterRisk, now: Date = new Date()): ReviewDue | null {
  if (risk.kind !== "assessed") return null; // nothing to review until there is a level
  const due = new Date(new Date(risk.assessedAt).getTime() + REVIEW_DAYS[risk.level] * DAY_MS);
  const daysLeft = Math.ceil((due.getTime() - now.getTime()) / DAY_MS);
  return { dueAt: due.toISOString(), overdue: daysLeft < 0, daysLeft };
}
