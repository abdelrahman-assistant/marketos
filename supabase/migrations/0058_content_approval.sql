-- 0058: Content approval — record who approved
-- Phase 05 already persisted approved_at; this adds the approver identity
-- (smallest addition needed — no separate review-history table).
-- Run in Supabase SQL editor.

ALTER TABLE public.content
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS content_approved_by_idx
  ON public.content (workspace_id, approved_by)
  WHERE approved_by IS NOT NULL;
