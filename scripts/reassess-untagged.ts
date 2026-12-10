// One-time re-assessment of results saved before framework tags existed (Decision 017).
// Runs the SAME pipeline as the Re-assess button (thin-input check → floor → Claude → validation → max)
// on each tool whose newest result is complete but untagged, and SAVES A NEW RESULT. Old results stay in
// the history exactly as they were (Decision 015). Results with a reviewer override are skipped and listed.
//
//   npm run reassess                                   → dry run: lists what would change and the AI cost. Writes nothing.
//   REASSESS_APPLY=<project-ref> npm run reassess      → does it, on the database whose ref you typed
//   REASSESS_ENV_FILE=.env.prod.local npm run reassess → reads keys from another env file (default .env.local)
//
// Needs in the env file: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (take it out afterwards, Decision 008),
// ANTHROPIC_API_KEY. Keys are never printed. Real orgs only: demo sandboxes are excluded.
import { createClient } from "@supabase/supabase-js";
import { test } from "vitest";
import { PROMPT_VERSION, toSnapshot } from "@/lib/assessment";
import { runAssessmentPipeline } from "@/lib/assessment-ai";
import { toInsertRow, type NewAssessment } from "@/lib/assessments-db";
import { COST_PER_ASSESSMENT_USD, planReassessment, projectRef, type PlanRow } from "@/lib/reassess";

/** Shown in the result's "Model · prompt" line, so a reader can tell a batch result from a button click. */
const BATCH_PROMPT_VERSION = `${PROMPT_VERSION} (batch)`;

test("re-assess untagged results", { timeout: 30 * 60_000 }, async () => {
  const envFile = process.env.REASSESS_ENV_FILE ?? ".env.local";
  process.loadEnvFile(envFile);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error(`Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in ${envFile}`);
  const ref = projectRef(url);
  const apply = process.env.REASSESS_APPLY;
  if (apply && apply !== ref) throw new Error(`REASSESS_APPLY is "${apply}" but ${envFile} points at "${ref}". Nothing was changed.`);

  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: demoOrgs, error: orgError } = await admin.from("organizations").select("id").eq("is_demo", true);
  if (orgError) throw new Error(`Reading organizations: ${orgError.message}`);
  const { data: rows, error: rowError } = await admin
    .from("assessments")
    .select("id, tool_id, org_id, status, citations, override_level, model, created_by, created_at");
  if (rowError) throw new Error(`Reading assessments: ${rowError.message}`);

  const plan = planReassessment(rows as PlanRow[], new Set((demoOrgs ?? []).map((o) => o.id)));
  const toolIds = [...plan.reassess, ...plan.skipped.map((s) => s.row)].map((r) => r.tool_id);
  const { data: tools, error: toolError } = await admin
    .from("tools")
    .select("id, name, vendor, purpose, data_types")
    .in("id", toolIds.length ? toolIds : ["00000000-0000-0000-0000-000000000000"]);
  if (toolError) throw new Error(`Reading tools: ${toolError.message}`);
  const toolById = new Map((tools ?? []).map((t) => [t.id as string, t]));
  const name = (toolId: string) => toolById.get(toolId)?.name ?? toolId;

  console.log(`\nDatabase: ${ref}  (${apply ? "APPLYING" : "dry run, nothing will be written"})`);
  console.log(`Already in the current format: ${plan.alreadyCurrent}`);
  console.log(`To re-assess: ${plan.reassess.length}, about $${(plan.reassess.length * COST_PER_ASSESSMENT_USD).toFixed(3)} in AI calls`);
  for (const r of plan.reassess) console.log(`  - ${name(r.tool_id)} (assessed ${r.created_at.slice(0, 10)})`);
  if (plan.skipped.length) {
    console.log(`Skipped, has a reviewer override (re-assess by hand if you want tags): ${plan.skipped.length}`);
    for (const s of plan.skipped) console.log(`  - ${name(s.row.tool_id)}`);
  }
  if (!apply) {
    console.log(`\nTo apply: REASSESS_APPLY=${ref} npm run reassess\n`);
    return;
  }

  let saved = 0;
  const problems: string[] = [];
  for (const old of plan.reassess) {
    const tool = toolById.get(old.tool_id);
    if (!tool) {
      problems.push(`${old.tool_id}: tool not found`);
      continue;
    }
    const startedAt = Date.now();
    // Today's tool details, exactly as the Re-assess button would send them.
    const snapshot = toSnapshot({ name: tool.name, vendor: tool.vendor, purpose: tool.purpose, dataTypes: tool.data_types });
    const result = await runAssessmentPipeline(snapshot, startedAt);
    if (result.kind !== "complete") {
      // Never swap a complete result for a less useful one in a batch: a person should look at it.
      const why = result.kind === "insufficient_info" ? "the AI asked for more information" : result.kind;
      problems.push(`${tool.name}: ${why}, kept the old result`);
      continue;
    }
    const record: NewAssessment = {
      toolId: tool.id,
      orgId: old.org_id,
      createdBy: old.created_by, // a re-run of their assessment; the "(batch)" prompt label shows no one clicked
      inputsSnapshot: snapshot,
      model: result.model,
      promptVersion: BATCH_PROMPT_VERSION,
      durationMs: Date.now() - startedAt,
      status: "complete",
      aiLevel: result.aiLevel,
      floorLevel: result.floor?.level ?? null,
      floorReason: result.floor?.reason ?? null,
      riskLevel: result.riskLevel,
      reasons: result.reasons,
      controls: result.controls,
      citations: result.citations,
      criteriaVersion: result.criteriaVersion,
    };
    const { error } = await admin.from("assessments").insert(toInsertRow(record));
    if (error) problems.push(`${tool.name}: couldn't save (${error.code})`);
    else {
      saved += 1;
      console.log(`  ✓ ${tool.name}: ${result.riskLevel}`);
    }
  }
  console.log(`\nSaved ${saved} new result(s). ${problems.length ? `Not changed: ${problems.length}` : "No problems."}`);
  for (const p of problems) console.log(`  - ${p}`);
  console.log("Now take SUPABASE_SERVICE_ROLE_KEY out of the env file (Decision 008).\n");
});
