// Public demo sandbox rules (Decision 012). No secrets or database calls in this file.
// The database counts usage (demo_ai_usage in migration 004); this file decides.

/** Real AI assessments one demo visitor may run in any 24 hours. */
export const DEMO_DAILY_PER_VISITOR = 3;
/** Real AI assessments ALL demo visitors together may run in any 24 hours (cost ceiling). */
export const DEMO_DAILY_ALL_VISITORS = 100;
/** Demo sandboxes are deleted after this long (migration 004b). */
export const DEMO_SANDBOX_HOURS = 24;

export const DEMO_LIMIT_VISITOR =
  `Demo limit reached: ${DEMO_DAILY_PER_VISITOR} AI assessments per visitor per day. Your tool is saved.`;
export const DEMO_LIMIT_ALL =
  "The demo has hit today's AI limit for all visitors. Your tool is saved; try again tomorrow.";
export const DEMO_LIMIT_UNKNOWN =
  "Demo assessments are paused right now. Your tool is saved; try again later.";

export type DemoUsage = { mine: number; allDemo: number };
export type DemoQuota = { allowed: true } | { allowed: false; message: string };

/** May this demo visitor run one more AI assessment? Unknown usage = no (fail closed, cost stays bounded). */
export function demoQuota(usage: DemoUsage | null): DemoQuota {
  if (!usage) return { allowed: false, message: DEMO_LIMIT_UNKNOWN };
  if (usage.allDemo >= DEMO_DAILY_ALL_VISITORS) return { allowed: false, message: DEMO_LIMIT_ALL };
  if (usage.mine >= DEMO_DAILY_PER_VISITOR) return { allowed: false, message: DEMO_LIMIT_VISITOR };
  return { allowed: true };
}
