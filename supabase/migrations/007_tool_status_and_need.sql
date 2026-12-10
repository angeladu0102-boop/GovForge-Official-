-- GovForge: shadow-AI status and "need it meets" (Decision 018).
-- Every tool now records whether it is Approved, In use but not approved (shadow AI), or Requested,
-- and the need it meets in the words of the people who use it.
-- The demo sandbox gets governance examples: two tools in use without approval, one request,
-- and reviewer overrides in both directions, so the register insights are never empty in a demo.
-- Run once per database (dev first, then prod) BEFORE merging the code (Decision 016).
-- SQL Editor → New query → paste → Run. Safe to re-run.

-- 1. New columns. Existing tools become "approved": they were added by the person managing the register.
alter table public.tools
  add column if not exists status text not null default 'approved';
alter table public.tools
  add column if not exists need text;

alter table public.tools drop constraint if exists tools_status_check;
alter table public.tools
  add constraint tools_status_check check (status in ('approved', 'in_use_unapproved', 'requested'));
alter table public.tools drop constraint if exists tools_need_length;
alter table public.tools
  add constraint tools_need_length check (need is null or char_length(trim(need)) between 1 and 300);
-- No grant change: tools already allows select, insert and update on all columns (migration 002).

-- 2. Demo governance examples. Keep the JSON free of apostrophes.
--    src/lib/demo.test.ts reads this file and checks every item against the app's rules.
create or replace function public.demo_governance_seed()
returns jsonb
language sql
immutable
as $seed$ select '{
  "statuses": [
    { "name": "Canva AI", "status": "approved", "need": "Make on-brand social images without waiting for the design queue" },
    { "name": "Microsoft 365 Copilot", "status": "approved", "need": "Spend less time summarizing email threads and meetings" },
    { "name": "GitHub Copilot", "status": "approved", "need": "Write routine code and tests faster" },
    { "name": "Otter.ai", "status": "in_use_unapproved", "need": "Take accurate call notes without typing during client calls" },
    { "name": "ChatGPT", "status": "in_use_unapproved", "need": "Understand long client contracts quickly before replying" }
  ],
  "requested": [
    {
      "name": "Notion AI",
      "vendor": "Notion",
      "team": "People and HR",
      "purpose": "The HR team wants to draft job descriptions and onboarding checklists from our internal templates in the shared Notion workspace.",
      "data_types": ["Internal business information"],
      "status": "requested",
      "need": "Draft job descriptions and onboarding checklists faster"
    }
  ],
  "overrides": [
    { "name": "Canva AI", "level": "Medium", "reason": "Some campaign photos show real customers, so likeness consent applies" },
    { "name": "GitHub Copilot", "level": "Low", "reason": "Business plan with retention off, and code review plus scanning are already required" }
  ]
}'::jsonb $seed$;

-- 3. Apply the examples to one sandbox. Safe to run twice: requested tools are skipped if present,
--    and an override is only added to a pre-written sample that has none.
create or replace function public.apply_demo_governance(sandbox uuid, uid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  seed jsonb := public.demo_governance_seed();
  item jsonb;
begin
  if not exists (select 1 from organizations where id = sandbox and is_demo) then
    return; -- never touch a real organization
  end if;

  update tools t
  set status = g.value ->> 'status', need = g.value ->> 'need'
  from jsonb_array_elements(seed -> 'statuses') g
  where t.org_id = sandbox and t.name = g.value ->> 'name';

  for item in select value from jsonb_array_elements(seed -> 'requested') loop
    insert into tools (org_id, name, vendor, purpose, team, data_types, owner_id, status, need)
    values (sandbox, item ->> 'name', item ->> 'vendor', item ->> 'purpose', item ->> 'team',
            array(select jsonb_array_elements_text(item -> 'data_types')), uid,
            item ->> 'status', item ->> 'need')
    on conflict do nothing;
  end loop;

  update assessments a
  set override_level = o.value ->> 'level',
      override_reason = o.value ->> 'reason',
      overridden_by = uid,
      overridden_at = now()
  from tools t, jsonb_array_elements(seed -> 'overrides') o
  where a.tool_id = t.id
    and t.org_id = sandbox
    and t.name = o.value ->> 'name'
    and a.model = 'demo-sample'
    and a.override_level is null;
end;
$$;

-- 4. New sandboxes: same as migration 006, then the governance examples.
create or replace function public.create_demo_sandbox()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  sandbox uuid;
  item jsonb;
  new_tool uuid;
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true then
    raise exception 'Demo sandboxes are only for demo visitors' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('demo-sandbox:' || uid::text));

  select org_id into sandbox from members where user_id = uid;
  if sandbox is not null then
    return sandbox;
  end if;

  insert into organizations (name, is_demo) values ('Demo organization', true)
  returning id into sandbox;
  insert into members (user_id, org_id, display_name) values (uid, sandbox, 'Demo visitor');

  for item in select value from jsonb_array_elements(public.demo_seed()) loop
    insert into tools (org_id, name, vendor, purpose, team, data_types, owner_id)
    values (sandbox, item ->> 'name', item ->> 'vendor', item ->> 'purpose', item ->> 'team',
            array(select jsonb_array_elements_text(item -> 'data_types')), uid)
    returning id into new_tool;

    insert into assessments (tool_id, org_id, status, ai_level, floor_level, floor_reason, risk_level,
                             reasons, controls, citations, criteria_version,
                             inputs_snapshot, model, prompt_version, duration_ms, created_by)
    values (new_tool, sandbox, 'complete', item ->> 'ai_level', item ->> 'floor_level', item ->> 'floor_reason',
            item ->> 'risk_level',
            public.demo_seed_texts(item -> 'reasons'), public.demo_seed_texts(item -> 'controls'),
            public.demo_seed_citations(item), 'criteria-v1',
            jsonb_build_object('name', item ->> 'name', 'vendor', item ->> 'vendor',
                               'purpose', item ->> 'purpose', 'dataTypes', item -> 'data_types'),
            'demo-sample', 'demo-seed-v2', 0, uid);
  end loop;

  perform public.apply_demo_governance(sandbox, uid);
  return sandbox;
end;
$$;

-- 5. Open sandboxes: add the examples now, so a sandbox opened before this migration matches.
do $$
declare
  r record;
begin
  for r in
    select o.id as org_id, m.user_id
    from organizations o
    join lateral (select user_id from members where org_id = o.id limit 1) m on true
    where o.is_demo
  loop
    perform public.apply_demo_governance(r.org_id, r.user_id);
  end loop;
end;
$$;

-- Grants: helpers are internal, like demo_seed().
revoke execute on function public.demo_governance_seed() from public, anon, authenticated;
revoke execute on function public.apply_demo_governance(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.create_demo_sandbox() from public, anon;
grant execute on function public.create_demo_sandbox() to authenticated;
