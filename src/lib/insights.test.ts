// Unit tests for register insights (Decision 018).
import { describe, expect, it } from "vitest";
import { overrideDirection, statusCounts, trainingPriority } from "@/lib/insights";
import type { RegisterRisk, RegisterRow } from "@/lib/register";
import type { RiskLevel } from "@/lib/risk-rules";
import type { ToolStatus } from "@/lib/tools";

let n = 0;
function row(opts: { team?: string | null; status?: ToolStatus; risk?: RegisterRisk }): RegisterRow {
  n++;
  return {
    id: String(n), name: `Tool ${n}`, vendor: null, purpose: "Used by the team for drafting", team: "team" in opts ? opts.team ?? null : "Ops",
    dataTypes: ["Internal business information"], status: opts.status ?? "approved", need: null,
    ownerName: "Ang", createdAt: "2026-11-20T00:00:00Z", updatedAt: "2026-11-20T00:00:00Z",
    risk: opts.risk ?? { kind: "not_assessed" },
  };
}
function assessed(level: RiskLevel, ruleLevel: RiskLevel = level): RegisterRisk {
  return { kind: "assessed", level, ruleLevel, overridden: level !== ruleLevel, outOfDate: false, assessedAt: "2026-12-01T00:00:00Z" };
}

describe("statusCounts", () => {
  it("counts each status", () => {
    const rows = [row({}), row({ status: "in_use_unapproved" }), row({ status: "in_use_unapproved" }), row({ status: "requested" })];
    expect(statusCounts(rows)).toEqual({ approved: 1, inUseUnapproved: 2, requested: 1 });
  });
});

describe("overrideDirection", () => {
  it("counts overrides that raised and lowered the AI/rules level", () => {
    const rows = [
      row({ risk: assessed("Medium", "Low") }), // up
      row({ risk: assessed("High", "Low") }), // up
      row({ risk: assessed("Low", "Medium") }), // down
      row({ risk: assessed("High") }), // no override
      row({}), // not assessed: not counted
    ];
    expect(overrideDirection(rows)).toEqual({ up: 2, down: 1, assessed: 4 });
  });

  it("ignores an override to the same level", () => {
    const same: RegisterRisk = { ...(assessed("Medium") as Extract<RegisterRisk, { kind: "assessed" }>), overridden: true };
    expect(overrideDirection([row({ risk: same })])).toEqual({ up: 0, down: 0, assessed: 1 });
  });
});

describe("trainingPriority", () => {
  it("puts teams with unapproved use first, then High-risk tools, and leaves out the rest", () => {
    const rows = [
      row({ team: "Marketing", risk: assessed("Low") }),
      row({ team: "Legal", status: "in_use_unapproved", risk: assessed("High") }),
      row({ team: "Client services", status: "in_use_unapproved" }),
      row({ team: "Client services", status: "in_use_unapproved", risk: assessed("High") }),
      row({ team: "Finance", risk: assessed("High") }),
    ];
    expect(trainingPriority(rows)).toEqual([
      { team: "Client services", tools: 2, inUseUnapproved: 2, high: 1 },
      { team: "Legal", tools: 1, inUseUnapproved: 1, high: 1 },
      { team: "Finance", tools: 1, inUseUnapproved: 0, high: 1 },
    ]);
  });

  it("groups tools without a team", () => {
    expect(trainingPriority([row({ team: null, status: "in_use_unapproved" })])[0].team).toBe("No team");
  });
});
