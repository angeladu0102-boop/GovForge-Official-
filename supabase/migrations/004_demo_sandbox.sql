-- GovForge Workstream 1: public demo sandbox (Decision 012).
-- Each visitor who clicks "Try the demo" gets a Supabase anonymous user and their OWN
-- demo organization, pre-filled with 5 sample tools. The existing row-level security
-- (current_org_id) keeps every sandbox apart from every other org, demo or real.
-- Before running: Supabase dashboard → Authentication → Sign In / Providers → turn on
-- "Allow anonymous sign-ins".
-- Run once in Supabase: SQL Editor → New query → paste → Run.

-- 1. Mark demo organizations, so limits and cleanup can never touch a real org.
alter table public.organizations
  add column if not exists is_demo boolean not null default false;

create index if not exists organizations_demo_created
  on public.organizations (created_at) where is_demo;

-- 2. The sample tools every sandbox starts with. Assessments are pre-written
--    (model "demo-sample"), so seeding costs $0 in AI calls. Levels follow the
--    rules floor (Decision 006); src/lib/demo.test.ts checks that.
--    Keep the JSON free of apostrophes; data_types must stay alphabetical.
create or replace function public.demo_seed()
returns jsonb
language sql
immutable
as $seed$ select '[
  {
    "name": "Canva AI",
    "vendor": "Canva",
    "team": "Marketing",
    "purpose": "The design team generates social media images and slide visuals from our public brand guidelines and published product photos.",
    "data_types": ["Public information only"],
    "ai_level": "Low",
    "floor_level": null,
    "floor_reason": null,
    "risk_level": "Low",
    "reasons": [
      "Only public brand assets and published photos go into the tool",
      "Outputs are reviewed by the design team before anything is posted",
      "No customer, employee or client information is involved"
    ],
    "controls": [
      "Keep a short list of approved inputs: public brand assets only",
      "Check generated images for trademark or likeness issues before publishing",
      "Use a team account owned by the company, not personal accounts"
    ]
  },
  {
    "name": "Microsoft 365 Copilot",
    "vendor": "Microsoft",
    "team": "Company-wide",
    "purpose": "All staff use Copilot inside Outlook, Teams and Word to summarize email threads, draft documents and recap meetings in our tenant.",
    "data_types": ["Employee personal data", "Internal business information"],
    "ai_level": "Medium",
    "floor_level": "Medium",
    "floor_reason": "Handles Employee personal data",
    "risk_level": "Medium",
    "reasons": [
      "Copilot can surface any file a user can open, so overshared folders become visible",
      "Meeting recaps and email summaries include employee personal data",
      "Data stays in the company tenant under the existing Microsoft agreement"
    ],
    "controls": [
      "Review SharePoint and OneDrive sharing before rollout to fix overshared files",
      "Apply sensitivity labels to HR and finance folders",
      "Tell staff that recaps are drafts and must be checked before sending"
    ]
  },
  {
    "name": "GitHub Copilot",
    "vendor": "GitHub",
    "team": "Engineering",
    "purpose": "Developers use code completion and chat in their editors while working in our private repositories for the customer portal.",
    "data_types": ["Source code"],
    "ai_level": "Medium",
    "floor_level": "Medium",
    "floor_reason": "Handles Source code",
    "risk_level": "Medium",
    "reasons": [
      "Proprietary source code is sent to the service to generate suggestions",
      "Suggestions can include insecure patterns or code with license obligations",
      "A business plan can exclude prompts and code from model training"
    ],
    "controls": [
      "Use the Business plan with prompt and code retention turned off",
      "Turn on the filter that blocks suggestions matching public code",
      "Keep code review and security scanning required before merge"
    ]
  },
  {
    "name": "Otter.ai",
    "vendor": "Otter.ai",
    "team": "Client services",
    "purpose": "Account managers record and transcribe client calls, including discussions of account balances, contracts and contact details.",
    "data_types": ["Client confidential information", "Customer personal data", "Financial data"],
    "ai_level": "High",
    "floor_level": "High",
    "floor_reason": "Handles Financial data",
    "risk_level": "High",
    "reasons": [
      "Full recordings of client calls include financial details and personal data",
      "Clients may not have agreed to being recorded or transcribed by a third party",
      "Transcripts can be shared by link outside the company"
    ],
    "controls": [
      "Get client consent before recording and note it in the call record",
      "Use an enterprise plan with single sign-on and admin control of sharing",
      "Set a retention period and delete recordings once notes are filed"
    ]
  },
  {
    "name": "ChatGPT",
    "vendor": "OpenAI",
    "team": "Legal and sales",
    "purpose": "Staff paste excerpts from client contracts into free personal ChatGPT accounts to summarize terms and draft replies.",
    "data_types": ["Client confidential information"],
    "ai_level": "High",
    "floor_level": "Medium",
    "floor_reason": "Handles Client confidential information",
    "risk_level": "High",
    "reasons": [
      "Client contract terms go into personal accounts the company cannot see or control",
      "Free accounts may use conversations to improve models unless settings are changed",
      "There is no record of what was shared or by whom"
    ],
    "controls": [
      "Move this use to a company-managed ChatGPT Enterprise or Team workspace",
      "Ban client confidential information in personal AI accounts in the AI use policy",
      "Train legal and sales staff on what can and cannot be pasted"
    ]
  }
]'::jsonb $seed$;

-- 3. Create the caller's sandbox. Only for anonymous (demo) users, only for themselves.
--    "security definer" lets it insert the org and member rows, which normal users can't.
--    Safe to call twice: returns the existing sandbox.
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

  -- A double-click runs this twice at once; the lock makes the second call wait, then reuse.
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
                             reasons, controls, inputs_snapshot, model, prompt_version, duration_ms, created_by)
    values (new_tool, sandbox, 'complete', item ->> 'ai_level', item ->> 'floor_level', item ->> 'floor_reason',
            item ->> 'risk_level', item -> 'reasons', item -> 'controls',
            jsonb_build_object('name', item ->> 'name', 'vendor', item ->> 'vendor',
                               'purpose', item ->> 'purpose', 'dataTypes', item -> 'data_types'),
            'demo-sample', 'demo-seed-v1', 0, uid);
  end loop;

  return sandbox;
end;
$$;

-- 4. Real AI assessments by demo users in the last 24 hours: the caller's own, and all demo
--    users together. The app compares these to its limits BEFORE calling Claude.
--    Pre-written samples and the code-side "not enough information" check (no AI call) don't count.
create or replace function public.demo_ai_usage()
returns table (mine integer, all_demo integer)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*) filter (where a.created_by = auth.uid())::integer,
    count(*)::integer
  from assessments a
  join organizations o on o.id = a.org_id
  where o.is_demo
    and a.model is not null
    and a.model <> 'demo-sample'
    and a.created_at > now() - interval '24 hours'
$$;

-- 5. Cleanup: delete demo orgs older than max_age (their tools, members and assessments go
--    with them), then the anonymous users that owned them. Never touches a real org.
--    Server-only: the daily schedule (004b) and scripts/reset-demo.mjs call it.
create or replace function public.purge_demo_sandboxes(max_age interval default interval '24 hours')
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  old_orgs uuid[];
  old_users uuid[];
begin
  select coalesce(array_agg(id), '{}') into old_orgs
  from organizations where is_demo and created_at < now() - max_age;

  select coalesce(array_agg(m.user_id), '{}') into old_users
  from members m where m.org_id = any (old_orgs);

  delete from organizations where id = any (old_orgs) and is_demo;
  delete from auth.users where id = any (old_users) and is_anonymous;

  return cardinality(old_orgs);
end;
$$;

-- Grants. Supabase lets every role run new functions by default, so take that away first.
revoke execute on function public.demo_seed() from public, anon, authenticated;
revoke execute on function public.create_demo_sandbox() from public, anon;
revoke execute on function public.demo_ai_usage() from public, anon;
revoke execute on function public.purge_demo_sandboxes(interval) from public, anon, authenticated;
grant execute on function public.create_demo_sandbox() to authenticated;
grant execute on function public.demo_ai_usage() to authenticated;
grant execute on function public.purge_demo_sandboxes(interval) to service_role;
