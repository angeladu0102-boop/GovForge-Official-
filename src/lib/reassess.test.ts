import { describe, expect, it } from "vitest";
import { planReassessment, projectRef, type PlanRow } from "@/lib/reassess";

const row = (over: Partial<PlanRow>): PlanRow => ({
  id: "a1",
  tool_id: "t1",
  org_id: "real",
  status: "complete",
  citations: null,
  override_level: null,
  model: "claude-haiku",
  created_by: "u1",
  created_at: "2026-12-01T00:00:00Z",
  ...over,
});

describe("planReassessment", () => {
  it("re-assesses a tool whose newest result is complete and untagged", () => {
    const plan = planReassessment([row({})], new Set());
    expect(plan.reassess.map((r) => r.id)).toEqual(["a1"]);
    expect(plan.alreadyCurrent).toBe(0);
  });

  it("looks only at the newest result per tool, so a tool re-assessed since Dec 8 is left alone", () => {
    const plan = planReassessment(
      [row({ id: "old" }), row({ id: "new", created_at: "2026-12-09T00:00:00Z", citations: { reasons: [], controls: [] } })],
      new Set(),
    );
    expect(plan.reassess).toEqual([]);
    expect(plan.alreadyCurrent).toBe(1);
  });

  it("skips a result with a reviewer override instead of hiding the reviewer's decision", () => {
    const plan = planReassessment([row({ override_level: "High" })], new Set());
    expect(plan.reassess).toEqual([]);
    expect(plan.skipped).toEqual([{ row: expect.objectContaining({ id: "a1" }), reason: "reviewer override" }]);
  });

  it("leaves 'Not enough information' results and demo sandboxes alone", () => {
    const plan = planReassessment(
      [
        row({ id: "thin", tool_id: "t2", status: "insufficient_info" }),
        row({ id: "demo", tool_id: "t3", org_id: "demo-org", model: "demo-sample" }),
      ],
      new Set(["demo-org"]),
    );
    expect(plan.reassess).toEqual([]);
    expect(plan.alreadyCurrent).toBe(1); // the thin one; the demo org isn't counted at all
  });

  it("orders the work oldest first, so a partial run fixes the oldest results first", () => {
    const plan = planReassessment(
      [row({ id: "b", tool_id: "t2", created_at: "2026-12-05T00:00:00Z" }), row({ id: "a", created_at: "2026-11-30T00:00:00Z" })],
      new Set(),
    );
    expect(plan.reassess.map((r) => r.id)).toEqual(["a", "b"]);
  });
});

describe("projectRef", () => {
  it("reads the project ref from a Supabase URL", () => {
    expect(projectRef("https://abcd1234.supabase.co")).toBe("abcd1234");
  });
});
