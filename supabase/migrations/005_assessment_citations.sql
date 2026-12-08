-- GovForge Workstream 2: framework citations on assessments (tech spec 3.11 [D10], Decision 013).
-- Additive only: no existing column changes, so old rows, the demo seed and the register keep working.
-- Run once per database (dev first, then prod): SQL Editor → New query → paste → Run. Safe to re-run.

alter table public.assessments
  add column if not exists citations jsonb,          -- {"reasons": [[ids]], "controls": [[ids]]}, same order as reasons/controls
  add column if not exists criteria_version text;    -- e.g. 'criteria-v1'; null = assessed before v2

-- Shape guard: citations only on complete assessments, always with their criteria version.
-- (Which IDs are allowed is checked in code against the versioned list, spec [D9].)
alter table public.assessments drop constraint if exists assessments_citations_shape;
alter table public.assessments add constraint assessments_citations_shape check (
  (citations is null and criteria_version is null)
  or (
    status = 'complete'
    and criteria_version is not null
    and jsonb_typeof(citations -> 'reasons') = 'array'
    and jsonb_typeof(citations -> 'controls') = 'array'
    and jsonb_array_length(citations -> 'reasons') = jsonb_array_length(reasons)
    and jsonb_array_length(citations -> 'controls') = jsonb_array_length(controls)
  )
);

-- No grant changes needed: `grant select, insert on public.assessments to authenticated` (migration 003)
-- covers the new columns, and the column-limited UPDATE grant means citations can't be edited after saving.
