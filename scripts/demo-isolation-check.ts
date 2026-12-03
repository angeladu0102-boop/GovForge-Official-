// Demo sandbox isolation check (Workstream 1, Decision 012). Runs with: npm run check:orgs
// Two demo visitors (anonymous sign-in, exactly what "Try the demo" does) and real user A,
// all with the public anon key, which is the access a browser has. Row-level security must keep
// every sandbox apart from every other org, demo or real. Hits the REAL Supabase project; no AI calls.
// Needs: anonymous sign-ins turned on, migration 004 run, and TEST_A_EMAIL / TEST_A_PASSWORD in .env.local.
// Side effect: 2 demo sandboxes per run; the daily cleanup (migration 004b) deletes them.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Missing file: the checks below fail with a clear message.
}

type Side = { db: SupabaseClient; userId: string; orgId: string };

function client() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function demoVisitor(label: string): Promise<Side> {
  const db = client();
  const { data, error } = await db.auth.signInAnonymously();
  if (error || !data.user) throw new Error(`Demo visitor ${label} could not sign in (anonymous sign-ins on?): ${error?.message}`);
  const { data: orgId, error: rpcError } = await db.rpc("create_demo_sandbox");
  if (rpcError || !orgId) throw new Error(`Demo visitor ${label} got no sandbox (migration 004 run?): ${rpcError?.message}`);
  return { db, userId: data.user.id, orgId };
}

async function realUserA(): Promise<Side> {
  const email = process.env.TEST_A_EMAIL;
  const password = process.env.TEST_A_PASSWORD;
  if (!email || !password) throw new Error("Set TEST_A_EMAIL and TEST_A_PASSWORD in .env.local");
  const db = client();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(`User A could not sign in: ${error?.message}`);
  const { data: me } = await db.from("members").select("org_id").eq("user_id", data.user.id).single();
  return { db, userId: data.user.id, orgId: me!.org_id };
}

let D1: Side;
let D2: Side;
let A: Side;
let d2ToolId: string;
let aToolId: string;

beforeAll(async () => {
  [D1, D2, A] = await Promise.all([demoVisitor("1"), demoVisitor("2"), realUserA()]);
  const { data: d2Tool } = await D2.db.from("tools").select("id").limit(1).single();
  d2ToolId = d2Tool!.id;
  const { data: aTool } = await A.db.from("tools").select("id").limit(1).single();
  aToolId = aTool!.id;
}, 30_000);

describe("Demo sandboxes: each visitor is their own organization", () => {
  it("13. a new visitor gets a private sandbox with the 5 sample tools, Low to High", async () => {
    expect(D1.orgId).not.toBe(D2.orgId);
    expect(D1.orgId).not.toBe(A.orgId);
    const { data: tools } = await D1.db.from("tools").select("org_id");
    expect(tools!.length).toBe(5);
    expect(tools!.every((t) => t.org_id === D1.orgId)).toBe(true);
    const { data: levels } = await D1.db.from("assessments").select("risk_level");
    expect(new Set(levels!.map((a) => a.risk_level))).toEqual(new Set(["Low", "Medium", "High"]));
  });

  it("14. a visitor cannot read another visitor's tools, assessments or org", async () => {
    const { data: tool } = await D1.db.from("tools").select("id").eq("id", d2ToolId);
    expect(tool).toEqual([]);
    const { data: assessments } = await D1.db.from("assessments").select("org_id");
    expect(assessments!.every((a) => a.org_id === D1.orgId)).toBe(true);
    const { data: orgs } = await D1.db.from("organizations").select("id");
    expect(orgs!.map((o) => o.id)).toEqual([D1.orgId]);
  });

  it("15. a visitor cannot change another visitor's tool (0 rows changed)", async () => {
    const { data } = await D1.db.from("tools").update({ team: "hacked by demo 1" }).eq("id", d2ToolId).select("id");
    expect(data ?? []).toEqual([]);
  });

  it("16. demo visitors and real orgs can't see each other, either way", async () => {
    const { data: aFromDemo } = await D1.db.from("tools").select("id").eq("id", aToolId);
    expect(aFromDemo).toEqual([]);
    const { data: realTools } = await A.db.from("tools").select("org_id");
    expect(realTools!.every((t) => t.org_id === A.orgId)).toBe(true);
    const { data: demoFromReal } = await A.db.from("tools").select("id").eq("id", d2ToolId);
    expect(demoFromReal).toEqual([]);
  });
});

describe("Demo functions only do what they should, for whom they should", () => {
  it("17. a real user cannot create a demo sandbox", async () => {
    const { error } = await A.db.rpc("create_demo_sandbox");
    expect(error).not.toBeNull();
  });

  it("18. a signed-out browser cannot create a demo sandbox", async () => {
    const { error } = await client().rpc("create_demo_sandbox");
    expect(error).not.toBeNull();
  });

  it("19. clicking twice reuses the same sandbox (no duplicates)", async () => {
    const { data } = await D1.db.rpc("create_demo_sandbox");
    expect(data).toBe(D1.orgId);
    const { data: tools } = await D1.db.from("tools").select("id");
    expect(tools!.length).toBe(5);
  });

  it("20. visitors and real users cannot run the cleanup", async () => {
    for (const side of [D1, A]) {
      const { error } = await side.db.rpc("purge_demo_sandboxes", { max_age: "0 seconds" });
      expect(error).not.toBeNull();
    }
  });

  it("21. sample assessments don't count against the AI limit", async () => {
    const { data } = await D1.db.rpc("demo_ai_usage").single<{ mine: number; all_demo: number }>();
    expect(data!.mine).toBe(0);
  });
});
