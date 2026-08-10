-- 0059: Content planned date — planning-only calendar field
-- planned_at drives the marketing calendar (Content Studio + Content Library cards
-- + Calendar drag & drop). It is independent of the workflow status and of the
-- legacy publishing pipeline, which continues to use scheduled_at.
-- Run in Supabase SQL editor.

ALTER TABLE public.content
  ADD COLUMN IF NOT EXISTS planned_at TIMESTAMPTZ;

-- Preserve existing calendar entries: previously scheduled content becomes planned.
UPDATE public.content
  SET planned_at = scheduled_at
  WHERE planned_at IS NULL AND scheduled_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS content_planned_at_idx
  ON public.content (workspace_id, planned_at)
  WHERE planned_at IS NOT NULL AND deleted_at IS NULL;
