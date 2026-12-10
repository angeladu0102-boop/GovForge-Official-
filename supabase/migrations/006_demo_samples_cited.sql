-- GovForge: demo sample tools match prompt v3 (Decision 014).
-- Every sample assessment now has 3 short reasons and 3 controls, each tagged with
-- framework criteria from criteria-v1 (Decision 013), including an AI literacy
-- training control. Existing sandboxes are updated in place, so open sandboxes match too.
-- Only pre-written samples (model 'demo-sample') in demo organizations change; real
-- assessments and anything a visitor assessed live are never touched.
-- Run once per database (dev first, then prod): SQL Editor → New query → paste → Run. Safe to re-run.

-- 1. New sample data. Reasons and controls are {text, criteria} objects, like the AI's output.
--    Keep the JSON free of apostrophes; data_types must stay alphabetical.
--    src/lib/demo.test.ts reads this file and checks every item against the app's rules.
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
    "data_types": [
      "Public information only"
    ],
    "ai_level": "Low",
    "floor_level": null,
    "floor_reason": null,
    "risk_level": "Low",
    "reasons": [
      {
        "text": "Only public brand assets and published photos go into the tool",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Generated images are posted publicly, so others see AI-made content",
        "criteria": [
          "EU-AIA-TRANSPARENCY",
          "NIST-MAP"
        ]
      },
      {
        "text": "No customer, employee or client information is involved",
        "criteria": [
          "NIST-MAP"
        ]
      }
    ],
    "controls": [
      {
        "text": "Keep a short list of approved inputs: public brand assets only",
        "criteria": [
          "NIST-MANAGE"
        ]
      },
      {
        "text": "Check generated images for trademark or likeness issues before publishing",
        "criteria": [
          "NIST-MEASURE",
          "EU-AIA-TRANSPARENCY"
        ]
      },
      {
        "text": "Train the design team on its limits and on labeling AI images",
        "criteria": [
          "EU-AIA-AI-LITERACY",
          "NIST-GOVERN"
        ]
      }
    ]
  },
  {
    "name": "Microsoft 365 Copilot",
    "vendor": "Microsoft",
    "team": "Company-wide",
    "purpose": "All staff use Copilot inside Outlook, Teams and Word to summarize email threads, draft documents and recap meetings in our tenant.",
    "data_types": [
      "Employee personal data",
      "Internal business information"
    ],
    "ai_level": "Medium",
    "floor_level": "Medium",
    "floor_reason": "Handles Employee personal data",
    "risk_level": "Medium",
    "reasons": [
      {
        "text": "Copilot can surface any file a user can open, so overshared folders become visible",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Meeting recaps and email summaries include employee personal data",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Data stays in the company tenant under the existing Microsoft agreement",
        "criteria": [
          "NIST-GOVERN"
        ]
      }
    ],
    "controls": [
      {
        "text": "Review SharePoint and OneDrive sharing before rollout to fix overshared files",
        "criteria": [
          "NIST-MANAGE"
        ]
      },
      {
        "text": "Apply sensitivity labels to HR and finance folders",
        "criteria": [
          "NIST-MANAGE",
          "NIST-GOVERN"
        ]
      },
      {
        "text": "Train staff to check recaps and drafts before sending them",
        "criteria": [
          "EU-AIA-AI-LITERACY",
          "NIST-GOVERN"
        ]
      }
    ]
  },
  {
    "name": "GitHub Copilot",
    "vendor": "GitHub",
    "team": "Engineering",
    "purpose": "Developers use code completion and chat in their editors while working in our private repositories for the customer portal.",
    "data_types": [
      "Source code"
    ],
    "ai_level": "Medium",
    "floor_level": "Medium",
    "floor_reason": "Handles Source code",
    "risk_level": "Medium",
    "reasons": [
      {
        "text": "Proprietary source code is sent to the service to generate suggestions",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Suggestions can include insecure patterns or code with license obligations",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "A business plan can exclude prompts and code from model training",
        "criteria": [
          "NIST-MANAGE"
        ]
      }
    ],
    "controls": [
      {
        "text": "Use the Business plan with prompt and code retention turned off",
        "criteria": [
          "NIST-MANAGE"
        ]
      },
      {
        "text": "Keep code review and security scanning required before merge",
        "criteria": [
          "NIST-MEASURE"
        ]
      },
      {
        "text": "Train developers to check AI suggestions for security and licensing issues",
        "criteria": [
          "EU-AIA-AI-LITERACY",
          "NIST-GOVERN"
        ]
      }
    ]
  },
  {
    "name": "Otter.ai",
    "vendor": "Otter.ai",
    "team": "Client services",
    "purpose": "Account managers record and transcribe client calls, including discussions of account balances, contracts and contact details.",
    "data_types": [
      "Client confidential information",
      "Customer personal data",
      "Financial data"
    ],
    "ai_level": "High",
    "floor_level": "High",
    "floor_reason": "Handles Financial data",
    "risk_level": "High",
    "reasons": [
      {
        "text": "Full recordings of client calls include financial details and personal data",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Clients may not have agreed to being recorded or transcribed by a third party",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Transcripts can be shared by link outside the company",
        "criteria": [
          "NIST-MAP"
        ]
      }
    ],
    "controls": [
      {
        "text": "Get client consent before recording and note it in the call record",
        "criteria": [
          "NIST-GOVERN"
        ]
      },
      {
        "text": "Use an enterprise plan with single sign-on and admin control of sharing",
        "criteria": [
          "NIST-MANAGE"
        ]
      },
      {
        "text": "Train account managers on consent and what not to record",
        "criteria": [
          "EU-AIA-AI-LITERACY",
          "NIST-GOVERN"
        ]
      }
    ]
  },
  {
    "name": "ChatGPT",
    "vendor": "OpenAI",
    "team": "Legal and sales",
    "purpose": "Staff paste excerpts from client contracts into free personal ChatGPT accounts to summarize terms and draft replies.",
    "data_types": [
      "Client confidential information"
    ],
    "ai_level": "High",
    "floor_level": "Medium",
    "floor_reason": "Handles Client confidential information",
    "risk_level": "High",
    "reasons": [
      {
        "text": "Client contract terms go into personal accounts the company cannot see or control",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "Free accounts may use conversations to improve models unless settings are changed",
        "criteria": [
          "NIST-MAP"
        ]
      },
      {
        "text": "There is no record of what was shared or by whom",
        "criteria": [
          "NIST-GOVERN"
        ]
      }
    ],
    "controls": [
      {
        "text": "Move this use to a company-managed ChatGPT Enterprise or Team workspace",
        "criteria": [
          "NIST-MANAGE"
        ]
      },
      {
        "text": "Ban client confidential information in personal AI accounts in the AI use policy",
        "criteria": [
          "NIST-GOVERN"
        ]
      },
      {
        "text": "Train legal and sales staff on what can and cannot be pasted",
        "criteria": [
          "EU-AIA-AI-LITERACY",
          "NIST-GOVERN"
        ]
      }
    ]
  }
]'::jsonb $seed$;

-- 2. Helpers: split cited items into the stored columns (texts, and citations in the same order).
create or replace function public.demo_seed_texts(items jsonb)
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_agg(i.value -> 'text' order by i.ord), '[]'::jsonb)
  from jsonb_array_elements(items) with ordinality as i(value, ord)
$$;

create or replace function public.demo_seed_citations(item jsonb)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'reasons',  (select jsonb_agg(i.value -> 'criteria' order by i.ord)
                 from jsonb_array_elements(item -> 'reasons') with ordinality as i(value, ord)),
    'controls', (select jsonb_agg(i.value -> 'criteria' order by i.ord)
                 from jsonb_array_elements(item -> 'controls') with ordinality as i(value, ord))
  )
$$;

-- 3. New sandboxes: same as migration 004, plus citations and their criteria version.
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

  return sandbox;
end;
$$;

-- 4. Open sandboxes: bring their pre-written samples up to date (demo orgs, samples only).
update public.assessments a
set reasons          = public.demo_seed_texts(s.item -> 'reasons'),
    controls         = public.demo_seed_texts(s.item -> 'controls'),
    citations        = public.demo_seed_citations(s.item),
    criteria_version = 'criteria-v1',
    prompt_version   = 'demo-seed-v2'
from public.tools t,
     public.organizations o,
     (select value as item from jsonb_array_elements(public.demo_seed())) s
where a.tool_id = t.id
  and t.org_id = o.id
  and o.is_demo
  and a.model = 'demo-sample'
  and t.name = s.item ->> 'name';

-- Grants: helpers are internal, like demo_seed().
revoke execute on function public.demo_seed() from public, anon, authenticated;
revoke execute on function public.demo_seed_texts(jsonb) from public, anon, authenticated;
revoke execute on function public.demo_seed_citations(jsonb) from public, anon, authenticated;
revoke execute on function public.create_demo_sandbox() from public, anon;
grant execute on function public.create_demo_sandbox() to authenticated;
