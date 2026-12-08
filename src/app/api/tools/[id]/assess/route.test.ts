// Route test: when the AI takes too long, the user gets the "took too long" message (504)
// and nothing is written. The tool was saved earlier and is only read here. Stage 5, [D3].
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  getCurrentMember: vi.fn(async () => ({ userId: "user-a", email: "a@test", displayName: "A", orgId: "org-a" })),
}));
vi.mock("@/lib/tools-db", () => ({
  getTool: vi.fn(async (id: string) => ({
    id,
    name: "Test tool",
    vendor: "Test vendor",
    purpose: "A purpose that is long enough to pass the thin input check for this test.",
    dataTypes: ["Health data"],
  })),
}));
vi.mock("@/lib/assessments-db", () => ({ insertAssessment: vi.fn() }));
vi.mock("@/lib/assessment-ai", () => ({ runAssessmentPipeline: vi.fn(async () => ({ kind: "timeout" })) }));
// Demo usage as the database would report it (Decision 012).
const usage = vi.hoisted(() => ({ result: { data: { mine: 0, all_demo: 0 } as unknown, error: null as unknown } }));
const rpc = vi.hoisted(() => vi.fn(() => ({ single: async () => usage.result })));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

import { POST } from "./route";
import { insertAssessment } from "@/lib/assessments-db";
import { runAssessmentPipeline } from "@/lib/assessment-ai";
import { getCurrentMember } from "@/lib/auth";

function call(id = "tool-1") {
  const req = new Request(`http://localhost/api/tools/${id}/assess`, { method: "POST" });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return POST(req as any, { params: Promise.resolve({ id }) } as any);
}

describe("POST /api/tools/{id}/assess when the AI is slow or down", () => {
  it("timeout → 504 'took too long, your tool is saved', nothing written", async () => {
    const res = await call();
    expect(res.status).toBe(504);
    expect(await res.json()).toEqual({ error: "The assessment took too long. Your tool is saved; try again." });
    expect(insertAssessment).not.toHaveBeenCalled();
  });

  it("AI down → 502 'unavailable, your tool is saved', nothing written", async () => {
    vi.mocked(runAssessmentPipeline).mockResolvedValueOnce({ kind: "unavailable" });
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "Assessment unavailable, your tool is saved, try again." });
    expect(insertAssessment).not.toHaveBeenCalled();
  });
});

describe("POST /api/tools/{id}/assess for demo visitors (Decision 012)", () => {
  const demoMember = { userId: "anon-1", email: "", displayName: "Demo visitor", orgId: "demo-1", isDemo: true };

  it("over the daily limit → 429 before any AI call, nothing written", async () => {
    vi.mocked(getCurrentMember).mockResolvedValueOnce(demoMember);
    vi.mocked(runAssessmentPipeline).mockClear();
    usage.result = { data: { mine: 3, all_demo: 3 }, error: null };
    const res = await call();
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/^Demo limit reached/);
    expect(runAssessmentPipeline).not.toHaveBeenCalled();
    expect(insertAssessment).not.toHaveBeenCalled();
  });

  it("usage can't be read → 429 (fails closed), no AI call", async () => {
    vi.mocked(getCurrentMember).mockResolvedValueOnce(demoMember);
    vi.mocked(runAssessmentPipeline).mockClear();
    usage.result = { data: null, error: { code: "PGRST", message: "down" } };
    const res = await call();
    expect(res.status).toBe(429);
    expect(runAssessmentPipeline).not.toHaveBeenCalled();
  });

  it("under the limit → the normal assessment runs", async () => {
    vi.mocked(getCurrentMember).mockResolvedValueOnce(demoMember);
    vi.mocked(runAssessmentPipeline).mockClear();
    usage.result = { data: { mine: 1, all_demo: 10 }, error: null };
    const res = await call();
    expect(res.status).toBe(504); // the mocked AI times out; the point is that it was called
    expect(runAssessmentPipeline).toHaveBeenCalledOnce();
  });

  it("real (non-demo) members never hit the demo limit check", async () => {
    rpc.mockClear();
    await call();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("POST /api/tools/{id}/assess saves framework citations ([D10], spec §3.11)", () => {
  it("a complete result is saved with its citations and criteria version → 201", async () => {
    const citations = { reasons: [["NIST-MAP"], ["NIST-MAP"], ["EU-AIA-TRANSPARENCY"]], controls: [["NIST-GOVERN"], ["NIST-MANAGE"], ["EU-AIA-AI-LITERACY"]] };
    vi.mocked(runAssessmentPipeline).mockResolvedValueOnce({
      kind: "complete",
      aiLevel: "High",
      floor: { level: "High", reason: "Handles Health data" },
      riskLevel: "High",
      reasons: ["r1", "r2", "r3"],
      controls: ["c1", "c2", "c3"],
      citations,
      criteriaVersion: "criteria-v1",
      model: "claude-haiku-5-5",
      promptVersion: "v2",
    });
    vi.mocked(insertAssessment).mockClear();
    vi.mocked(insertAssessment).mockResolvedValueOnce({ id: "a-1" } as never);
    const res = await call();
    expect(res.status).toBe(201);
    expect(insertAssessment).toHaveBeenCalledWith(expect.objectContaining({ status: "complete", citations, criteriaVersion: "criteria-v1" }));
  });
});
