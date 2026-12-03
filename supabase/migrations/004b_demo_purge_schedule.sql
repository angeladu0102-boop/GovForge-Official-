-- GovForge Workstream 1: delete demo sandboxes older than 24 hours, every day (Decision 012).
-- Runs inside the database with pg_cron, so no admin key has to live on Vercel.
-- Before running: Supabase dashboard → Database → Extensions → turn on pg_cron.
-- Run once in Supabase: SQL Editor → New query → paste → Run. Re-running just updates the job.

create extension if not exists pg_cron;

-- 03:17 UTC daily (2:17 pm Sydney, 7:17 pm LA). Same name = replaces the old schedule.
select cron.schedule(
  'purge-demo-sandboxes',
  '17 3 * * *',
  $$select public.purge_demo_sandboxes(interval '24 hours')$$
);

-- Check it:    select jobname, schedule, active from cron.job;
-- Last runs:   select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
