// Unit tests for review due (Decision 018).
import { describe, expect, it } from "vitest";
import type { RegisterRisk } from "@/lib/register";
import { REVIEW_DAYS, reviewDue } from "@/lib/review";
import type { RiskLevel } from "@/lib/risk-rules";

const assessedAt = "2026-12-01T00:00:00Z";
function risk(level: RiskLevel, ruleLevel: RiskLevel = level): RegisterRisk {
  return { kind: "assessed", level, ruleLevel, overridden: level !== ruleLevel, outOfDate: false, assessedAt };
}

describe("reviewDue", () => {
  it("is 90 / 180 / 365 days after the assessment for High / Medium / Low", () => {
    const now = new Date(assessedAt);
    for (const level of ["High", "Medium", "Low"] as const) {
      const due = reviewDue(risk(level), now)!;
      expect(due.daysLeft).toBe(REVIEW_DAYS[level]);
      expect(due.overdue).toBe(false);
    }
    expect(reviewDue(risk("High"), now)!.dueAt).toBe("2027-03-01T00:00:00.000Z");
  });

  it("uses the reviewer's override, not the AI/rules level", () => {
    const due = reviewDue(risk("High", "Low"), new Date(assessedAt))!;
    expect(due.daysLeft).toBe(90);
  });

  it("is overdue once the date has passed", () => {
    const due = reviewDue(risk("High"), new Date("2027-03-05T00:00:00Z"))!;
    expect(due.overdue).toBe(true);
    expect(due.daysLeft).toBeLessThan(0);
  });

  it("is not due on the due date itself", () => {
    expect(reviewDue(risk("High"), new Date("2027-03-01T00:00:00Z"))!.overdue).toBe(false);
  });

  it("has no date until there is a level", () => {
    expect(reviewDue({ kind: "not_assessed" })).toBeNull();
    expect(reviewDue({ kind: "insufficient_info", assessedAt, outOfDate: false })).toBeNull();
  });
});
