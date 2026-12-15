// Unit tests for assessment rules: output validation, thin input ([D4]), out of date ([D2]), override input.
import { describe, expect, it } from "vitest";
import { absoluteClaim, aiOutputSchema, currentFormat, isOutOfDate, overrideInputSchema, thinInputCheck, toSnapshot } from "@/lib/assessment";
import { DEMO_SAMPLES } from "@/lib/demo-samples";
import { CRITERIA } from "@/lib/frameworks/criteria-v1";

const cite = (text: string, criteria: string[] = ["NIST-MAP"]) => ({ text, criteria });
const three = [cite("one reason"), cite("two reason"), cite("three reason")];

describe("aiOutputSchema rejects anything but a valid result", () => {
  const valid = { status: "complete", risk_level: "Medium", reasons: three, controls: three };

  it("accepts a valid complete result", () => {
    expect(aiOutputSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts every ID on the verified list", () => {
    for (const c of CRITERIA) {
      expect(aiOutputSchema.safeParse({ ...valid, reasons: [cite("a", [c.id]), ...three.slice(1)] }).success).toBe(true);
    }
  });

  it("[D14] keeps only the first 3 reasons and controls when the model sends 4 or 5", () => {
    const five = [...three, cite("four"), cite("five", ["NIST-GOVERN"])];
    const parsed = aiOutputSchema.parse({ ...valid, reasons: five, controls: five.slice(0, 4) });
    if (parsed.status !== "complete") throw new Error("expected complete");
    expect(parsed.reasons).toEqual(three);
    expect(parsed.controls).toEqual(three);
  });

  it("accepts a valid insufficient_info result", () => {
    expect(aiOutputSchema.safeParse({ status: "insufficient_info", missing_info: ["Who uses it"] }).success).toBe(true);
  });

  const bad: [string, unknown][] = [
    ['level "Moderate"', { ...valid, risk_level: "Moderate" }],
    ['level "high" (wrong case)', { ...valid, risk_level: "high" }],
    ["missing level", { ...valid, risk_level: undefined }],
    ["2 reasons", { ...valid, reasons: three.slice(0, 2) }],
    ["6 controls", { ...valid, controls: [...three, ...three] }],
    ["a reason over 200 characters", { ...valid, reasons: [...three.slice(0, 2), cite("x".repeat(201))] }],
    ["an empty reason", { ...valid, reasons: [...three.slice(0, 2), cite("  ")] }],
    // [D8]/[D9] framework citations (spec §3.11)
    ["a reason as plain text (no citations)", { ...valid, reasons: ["one", "two", "three"] }],
    ["a criterion ID not on the list", { ...valid, controls: [...three.slice(0, 2), cite("c", ["EU-AIA-ARTICLE-99"])] }],
    ["a made-up NIST ID", { ...valid, reasons: [...three.slice(0, 2), cite("r", ["NIST-GOVERN-1.1"])] }],
    ["an item citing nothing", { ...valid, reasons: [...three.slice(0, 2), cite("r", [])] }],
    ["an item citing 3 criteria", { ...valid, reasons: [...three.slice(0, 2), cite("r", ["NIST-MAP", "NIST-GOVERN", "NIST-MANAGE"])] }],
    ["an extra field on an item", { ...valid, reasons: [...three.slice(0, 2), { ...cite("r"), source: "x" }] }],
    ["an extra field", { ...valid, note: "extra text" }],
    ["insufficient_info with a guessed level", { status: "insufficient_info", missing_info: ["x"], risk_level: "Low" }],
    ["insufficient_info with nothing to add", { status: "insufficient_info", missing_info: [] }],
    ["unknown status", { ...valid, status: "done" }],
    ["plain text", "Medium risk"],
  ];
  for (const [label, input] of bad) {
    it(`rejects ${label}`, () => {
      expect(aiOutputSchema.safeParse(input).success).toBe(false);
    });
  }
});

describe("thinInputCheck ([D4]: under 12 words → insufficient, no AI call)", () => {
  it("flags a one-word purpose", () => {
    expect(thinInputCheck("writing")).not.toBeNull();
  });
  it("flags 11 words", () => {
    expect(thinInputCheck("one two three four five six seven eight nine ten eleven")).not.toBeNull();
  });
  it("passes 12 words", () => {
    expect(thinInputCheck("one two three four five six seven eight nine ten eleven twelve")).toBeNull();
  });
  it("ignores extra spaces", () => {
    expect(thinInputCheck("   a    b   ")).not.toBeNull();
  });
  it("12 words with extra spaces between them still passes", () => {
    expect(thinInputCheck("one  two  three four five six seven eight nine ten eleven   twelve")).toBeNull();
  });
});

describe("isOutOfDate ([D2]: any input sent to the AI changed)", () => {
  const tool = {
    name: "Otter.ai",
    vendor: "Otter",
    purpose: "Transcribes client meetings",
    dataTypes: ["Client confidential information", "Internal business information"],
  };
  const snapshot = toSnapshot(tool);

  it("same inputs → current", () => {
    expect(isOutOfDate(tool, snapshot)).toBe(false);
  });
  it("data types in a different order → still current", () => {
    expect(isOutOfDate({ ...tool, dataTypes: [...tool.dataTypes].reverse() }, snapshot)).toBe(false);
  });
  it("spaces at either end → still current", () => {
    expect(isOutOfDate({ ...tool, name: " Otter.ai " }, snapshot)).toBe(false);
  });
  it("no vendor vs. empty vendor → still current", () => {
    const noVendor = { ...tool, vendor: null };
    expect(isOutOfDate({ ...tool, vendor: "" }, toSnapshot(noVendor))).toBe(false);
  });
  it.each([
    ["name", { name: "Otter" }],
    ["vendor", { vendor: "Otter.ai Inc" }],
    ["purpose", { purpose: "Transcribes client and patient meetings" }],
    ["data types", { dataTypes: [...tool.dataTypes, "Health data"] }],
  ])("changed %s → out of date", (_field, change) => {
    expect(isOutOfDate({ ...tool, ...change }, snapshot)).toBe(true);
  });
  it("removed data type → out of date", () => {
    expect(isOutOfDate({ ...tool, dataTypes: [tool.dataTypes[0]] }, snapshot)).toBe(true);
  });
  it("capitalization change only → still current", () => {
    expect(isOutOfDate({ ...tool, purpose: "transcribes CLIENT meetings" }, snapshot)).toBe(false);
  });
  it("team is not sent to the AI, so it isn't part of the snapshot", () => {
    expect(Object.keys(snapshot).sort()).toEqual(["dataTypes", "name", "purpose", "vendor"]);
  });
});

describe("overrideInputSchema (spec 3.7)", () => {
  it("accepts a level and a 10-character reason", () => {
    expect(overrideInputSchema.safeParse({ level: "High", reason: "1234567890" }).success).toBe(true);
  });
  it("rejects a reason under 10 characters (after trimming)", () => {
    expect(overrideInputSchema.safeParse({ level: "High", reason: "   too short   " }).success).toBe(false);
  });
  it("rejects an invalid level", () => {
    expect(overrideInputSchema.safeParse({ level: "Critical", reason: "a perfectly good reason" }).success).toBe(false);
  });
});

describe("[D15] currentFormat: every result reads in today's format", () => {
  const snap = { name: "Gemini", vendor: "Google", purpose: "p", dataTypes: [] };
  const ids = (n: number, training?: number) =>
    Array.from({ length: n }, (_, i) => (i === training ? ["EU-AIA-AI-LITERACY"] : ["NIST-MANAGE"]));
  const texts = (n: number) => Array.from({ length: n }, (_, i) => `item ${i + 1}`);

  it("shows the first 3 of an older 5-item result, with matching tags", () => {
    const out = currentFormat({ model: "claude-haiku-5-5", reasons: texts(5), controls: texts(4), citations: { reasons: ids(5), controls: ids(4) }, criteria_version: "criteria-v1", inputs_snapshot: snap });
    expect(out.reasons).toEqual(["item 1", "item 2", "item 3"]);
    expect(out.controls).toEqual(["item 1", "item 2", "item 3"]);
    expect(out.citations?.reasons).toHaveLength(3);
  });

  it("keeps the staff-training control when it was 4th or 5th", () => {
    const out = currentFormat({ model: "claude-haiku-5-5", reasons: texts(5), controls: texts(5), citations: { reasons: ids(5), controls: ids(5, 4) }, criteria_version: "criteria-v1", inputs_snapshot: snap });
    expect(out.controls).toEqual(["item 1", "item 2", "item 5"]);
    expect(out.citations?.controls[2]).toEqual(["EU-AIA-AI-LITERACY"]);
  });

  it("leaves a 3-item result exactly as saved", () => {
    const row = { model: "claude-haiku-5-5", reasons: texts(3), controls: texts(3), citations: { reasons: ids(3), controls: ids(3, 1) }, criteria_version: "criteria-v1", inputs_snapshot: snap };
    expect(currentFormat(row)).toEqual({ reasons: row.reasons, controls: row.controls, citations: row.citations, criteriaVersion: "criteria-v1" });
  });

  it("shows today's text and tags for a pre-written demo sample, even an old untagged row", () => {
    const out = currentFormat({ model: "demo-sample", reasons: texts(3), controls: texts(3), citations: null, criteria_version: null, inputs_snapshot: { ...snap, name: "ChatGPT" } });
    expect(out.citations?.controls[2]).toContain("EU-AIA-AI-LITERACY");
    expect(out.criteriaVersion).toBe("criteria-v1");
    expect(out.reasons[0]).toMatch(/personal accounts/);
  });
});

describe("absoluteClaim (Decision 019: controls reduce risk, never remove it)", () => {
  it.each([
    "Use the enterprise plan to eliminate data leakage",
    "This guarantees client data stays private",
    "Makes the tool risk-free for client work",
    "Turn on SSO, which prevents all unauthorized access",
    "Fully secures every transcript",
    "Removes the risk of oversharing",
  ])("flags %j", (text) => {
    expect(absoluteClaim(text)).not.toBeNull();
  });

  it.each([
    "Turn off chat history to lower the chance client data is kept",
    "Move this use to a company-managed enterprise workspace",
    "Train staff on what can and cannot be pasted",
    "Review sharing settings to reduce oversharing before rollout",
  ])("allows %j", (text) => {
    expect(absoluteClaim(text)).toBeNull();
  });

  it("no demo sample control claims to remove a risk", () => {
    for (const s of DEMO_SAMPLES) for (const c of s.controls) expect(absoluteClaim(c.text), `${s.name}: ${c.text}`).toBeNull();
  });
});
