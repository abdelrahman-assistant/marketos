-- 0062: Scheduled post reminder flag
--
-- NOTE: The original spec assumed a `posts` table with `scheduled_at` and
-- `status = 'scheduled'`. In the CURRENT schema that status no longer exists
-- (migration 0057 remapped 'scheduled' -> 'approved'; publishing was deferred),
-- and the live "schedule a post" field is `content.planned_at` (the Marketing
-- Calendar, migration 0059). Therefore the reminder window is keyed on
-- `planned_at`, not `scheduled_at`.
--
-- Run via `supabase db push` (or paste in SQL Editor).

ALTER TABLE public.content
  ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN NOT NULL DEFAULT false;

-- Partial index to make the 5-minute cron scan cheap.
CREATE INDEX IF NOT EXISTS idx_content_reminder_window
  ON public.content (planned_at)
  WHERE reminder_sent = false AND deleted_at IS NULL;
