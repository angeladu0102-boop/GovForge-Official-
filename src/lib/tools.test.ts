// Unit tests for the tool status and need fields (Decision 018).
import { describe, expect, it } from "vitest";
import { toolInputSchema } from "@/lib/tools";

const base = { name: "Otter.ai", purpose: "Transcribe client calls", dataTypes: ["Customer personal data"] };

describe("tool status and need", () => {
  it("defaults to Approved with no need, so older clients keep working", () => {
    const parsed = toolInputSchema.parse(base);
    expect(parsed.status).toBe("approved");
    expect(parsed.need).toBe("");
  });
  it("accepts shadow AI and requests", () => {
    expect(toolInputSchema.parse({ ...base, status: "in_use_unapproved" }).status).toBe("in_use_unapproved");
    expect(toolInputSchema.parse({ ...base, status: "requested", need: "  Faster call notes  " }).need).toBe("Faster call notes");
  });
  it("rejects an unknown status and a need over 300 characters", () => {
    expect(toolInputSchema.safeParse({ ...base, status: "banned" }).success).toBe(false);
    expect(toolInputSchema.safeParse({ ...base, need: "x".repeat(301) }).success).toBe(false);
  });
});
