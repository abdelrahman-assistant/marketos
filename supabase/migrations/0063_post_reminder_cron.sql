-- 0063: Enable extensions required by the post-reminder cron job.
--
-- SECURITY: this migration intentionally does NOT register the cron job.
-- Migrations are committed to git, so the cron's CRON_SECRET must not live
-- here. Register the cron manually (once) in the Supabase SQL Editor — see
-- "Post-reminder cron (run once)" in README.md. The SQL there uses a
-- placeholder you replace locally, so no secret is ever committed.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
