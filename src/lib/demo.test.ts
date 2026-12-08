import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { aiOutputSchema, thinInputCheck } from "@/lib/assessment";
import {
  DEMO_DAILY_ALL_VISITORS,
  DEMO_DAILY_PER_VISITOR,
  DEMO_LIMIT_ALL,
  DEMO_LIMIT_UNKNOWN,
  DEMO_LIMIT_VISITOR,
  demoQuota,
} from "@/lib/demo";
import { computeFloor, finalLevel, type RiskLevel } from "@/lib/risk-rules";
import { toolInputSchema } from "@/lib/tools";

describe("demo AI limit (Decision 012)", () => {
  it("allows a visitor under both limits", () => {
    expect(demoQuota({ mine: DEMO_DAILY_PER_VISITOR - 1, allDemo: 0 })).toEqual({ allowed: true });
  });
  it("blocks a visitor at their own limit", () => {
    expect(demoQuota({ mine: DEMO_DAILY_PER_VISITOR, allDemo: 5 })).toEqual({ allowed: false, message: DEMO_LIMIT_VISITOR });
  });
  it("blocks everyone at the all-visitors ceiling, even a new visitor", () => {
    expect(demoQuota({ mine: 0, allDemo: DEMO_DAILY_ALL_VISITORS })).toEqual({ allowed: false, message: DEMO_LIMIT_ALL });
  });
  it("fails closed when usage can't be read", () => {
    expect(demoQuota(null)).toEqual({ allowed: false, message: DEMO_LIMIT_UNKNOWN });
  });
});

// The sample tools live in the SQL migration; read them from there so the test checks what ships.
type SeedTool = {
  name: string; vendor: string; team: string; purpose: string; data_types: string[];
  ai_level: RiskLevel; floor_level: RiskLevel | null; floor_reason: string | null; risk_level: RiskLevel;
  reasons: string[]; controls: string[];
};
const sql = readFileSync(path.resolve(import.meta.dirname, "../../supabase/migrations/004_demo_sandbox.sql"), "utf8");
const seed: SeedTool[] = JSON.parse(sql.match(/\$seed\$ select '([\s\S]*?)'::jsonb \$seed\$/)![1]);

describe("demo sample tools (migration 004)", () => {
  it("has the 5 planned tools with Low, Medium and High examples", () => {
    expect(seed.map((t) => t.name)).toEqual(["Canva AI", "Microsoft 365 Copilot", "GitHub Copilot", "Otter.ai", "ChatGPT"]);
    expect(new Set(seed.map((t) => t.risk_level))).toEqual(new Set(["Low", "Medium", "High"]));
  });

  it.each(seed.map((t) => [t.name, t] as const))("%s is a valid tool and a valid assessment", (_name, t) => {
    expect(toolInputSchema.safeParse({ name: t.name, vendor: t.vendor, purpose: t.purpose, team: t.team, dataTypes: t.data_types }).success).toBe(true);
    expect(thinInputCheck(t.purpose)).toBeNull(); // detailed enough that a real assessment would run
    // Samples are pre-v2 rows (no citations yet; Decision 013 D7 follow-up), so check the stored text rules:
    // a valid level and 3–5 items of 1–200 characters each.
    const cite = (items: string[]) => items.map((text) => ({ text, criteria: ["NIST-MAP"] }));
    expect(aiOutputSchema.safeParse({ status: "complete", risk_level: t.ai_level, reasons: cite(t.reasons), controls: cite(t.controls) }).success).toBe(true);
    expect([...t.data_types].sort()).toEqual(t.data_types); // matches toSnapshot, so never "Out of date"
  });

  it.each(seed.map((t) => [t.name, t] as const))("%s follows the rules floor (Decision 006)", (_name, t) => {
    const floor = computeFloor(t.data_types);
    expect(t.floor_level).toBe(floor?.level ?? null);
    expect(t.floor_reason).toBe(floor?.reason ?? null);
    expect(t.risk_level).toBe(finalLevel(floor, t.ai_level));
  });
});
