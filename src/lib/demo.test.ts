import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { aiOutputSchema, thinInputCheck, wordCount } from "@/lib/assessment";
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
import { DEMO_SAMPLES } from "@/lib/demo-samples";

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
  reasons: CitedItem[]; controls: CitedItem[];
};
type CitedItem = { text: string; criteria: string[] };
// Migration 006 replaced the sample data from 004 (Decision 014): 3 cited items each.
const sql = readFileSync(path.resolve(import.meta.dirname, "../../supabase/migrations/006_demo_samples_cited.sql"), "utf8");
const seed: SeedTool[] = JSON.parse(sql.match(/\$seed\$ select '([\s\S]*?)'::jsonb \$seed\$/)![1]);

describe("demo sample tools (migration 006)", () => {
  it("has the 5 planned tools with Low, Medium and High examples", () => {
    expect(seed.map((t) => t.name)).toEqual(["Canva AI", "Microsoft 365 Copilot", "GitHub Copilot", "Otter.ai", "ChatGPT"]);
    expect(new Set(seed.map((t) => t.risk_level))).toEqual(new Set(["Low", "Medium", "High"]));
  });

  it.each(seed.map((t) => [t.name, t] as const))("%s is a valid tool and a valid assessment", (_name, t) => {
    expect(toolInputSchema.safeParse({ name: t.name, vendor: t.vendor, purpose: t.purpose, team: t.team, dataTypes: t.data_types }).success).toBe(true);
    expect(thinInputCheck(t.purpose)).toBeNull(); // detailed enough that a real assessment would run
    // Same rules as a live AI answer (prompt v3): valid level, listed criteria IDs, exactly 3 short items each.
    expect(aiOutputSchema.safeParse({ status: "complete", risk_level: t.ai_level, reasons: t.reasons, controls: t.controls }).success).toBe(true);
    expect([t.reasons.length, t.controls.length]).toEqual([3, 3]);
    for (const item of [...t.reasons, ...t.controls]) expect(wordCount(item.text)).toBeLessThanOrEqual(15);
    // Decision 014: every sample has a staff-training control tagged AI literacy.
    expect(t.controls.some((c) => c.criteria.includes("EU-AIA-AI-LITERACY"))).toBe(true);
    expect([...t.data_types].sort()).toEqual(t.data_types); // matches toSnapshot, so never "Out of date"
  });

  it.each(seed.map((t) => [t.name, t] as const))("%s follows the rules floor (Decision 006)", (_name, t) => {
    const floor = computeFloor(t.data_types);
    expect(t.floor_level).toBe(floor?.level ?? null);
    expect(t.floor_reason).toBe(floor?.reason ?? null);
    expect(t.risk_level).toBe(finalLevel(floor, t.ai_level));
  });
});

describe("demo sample text in the app matches migration 006 (Decision 015)", () => {
  it("has the same reasons, controls and tags for every sample", () => {
    expect(DEMO_SAMPLES.map(({ name, reasons, controls }) => ({ name, reasons, controls }))).toEqual(
      seed.map(({ name, reasons, controls }) => ({ name, reasons, controls })),
    );
  });
});

// Migration 007 (Decision 018): governance examples, so the register insights are never empty in a demo.
type Gov = {
  statuses: { name: string; status: string; need: string }[];
  requested: (Omit<SeedTool, "ai_level" | "floor_level" | "floor_reason" | "risk_level" | "reasons" | "controls"> & { status: string; need: string })[];
  overrides: { name: string; level: RiskLevel; reason: string }[];
};
const sql007 = readFileSync(path.resolve(import.meta.dirname, "../../supabase/migrations/007_tool_status_and_need.sql"), "utf8");
const gov: Gov = JSON.parse(sql007.match(/\$seed\$ select '([\s\S]*?)'::jsonb \$seed\$/)![1]);

describe("demo governance examples (migration 007)", () => {
  it("gives every sample tool a valid status and need", () => {
    expect(gov.statuses.map((s) => s.name)).toEqual(seed.map((t) => t.name));
    for (const s of gov.statuses) {
      const t = seed.find((x) => x.name === s.name)!;
      const input = { name: t.name, vendor: t.vendor, purpose: t.purpose, team: t.team, dataTypes: t.data_types, status: s.status, need: s.need };
      expect(toolInputSchema.safeParse(input).success).toBe(true);
    }
  });

  it("shows shadow AI: at least two tools in use without approval, in different teams", () => {
    const unapproved = gov.statuses.filter((s) => s.status === "in_use_unapproved").map((s) => seed.find((t) => t.name === s.name)!.team);
    expect(new Set(unapproved).size).toBeGreaterThanOrEqual(2);
  });

  it("adds a valid requested tool that is not one of the samples", () => {
    for (const t of gov.requested) {
      expect(seed.map((s) => s.name)).not.toContain(t.name);
      expect(t.status).toBe("requested");
      const input = { name: t.name, vendor: t.vendor, purpose: t.purpose, team: t.team, dataTypes: t.data_types, status: t.status, need: t.need };
      expect(toolInputSchema.safeParse(input).success).toBe(true);
      expect(thinInputCheck(t.purpose)).toBeNull(); // a visitor can assess it live
    }
  });

  it("has reviewer overrides in both directions, with valid reasons", () => {
    const dirs = gov.overrides.map((o) => {
      const t = seed.find((s) => s.name === o.name)!;
      expect(o.reason.trim().length).toBeGreaterThanOrEqual(10); // same rule as the database
      return Math.sign(["Low", "Medium", "High"].indexOf(o.level) - ["Low", "Medium", "High"].indexOf(t.risk_level));
    });
    expect(new Set(dirs)).toEqual(new Set([1, -1]));
  });
});
