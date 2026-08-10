-- 0057: Phase 05 — Content review workflow
-- New status workflow: draft → in_review → changes_requested → approved → ready.
-- Publishing is DEFERRED to post-MVP; legacy columns (platform, scheduled_at,
-- published_at) are preserved for future compatibility.
-- Run in Supabase SQL editor. RLS reuses user_has_workspace_access().

-- =============================================
-- 1. New columns
-- =============================================
ALTER TABLE public.content
  ADD COLUMN IF NOT EXISTS platforms TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_notes TEXT,
  ADD COLUMN IF NOT EXISTS submitted_for_review_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- =============================================
-- 2. Normalize statuses (old publishing → new workflow)
--    IMPORTANT: drop the old check constraint BEFORE the UPDATEs,
--    otherwise the legacy constraint rejects the new statuses.
-- =============================================
ALTER TABLE public.content
  DROP CONSTRAINT IF EXISTS content_status_check;

UPDATE public.content SET status = 'approved' WHERE status = 'scheduled';
UPDATE public.content SET status = 'ready' WHERE status = 'published';
UPDATE public.content SET status = 'draft'
  WHERE status NOT IN ('draft', 'in_review', 'changes_requested', 'approved', 'ready');

ALTER TABLE public.content
  ADD CONSTRAINT content_status_check
  CHECK (status IN ('draft', 'in_review', 'changes_requested', 'approved', 'ready'));

-- =============================================
-- 3. Backfill platforms from legacy single-platform field
-- =============================================
UPDATE public.content
  SET platforms = ARRAY[platform]
  WHERE platform IS NOT NULL AND platform != '' AND cardinality(platforms) = 0;

-- =============================================
-- 4. Indexes
-- =============================================
CREATE INDEX IF NOT EXISTS content_assigned_to_idx ON public.content (workspace_id, assigned_to);
CREATE INDEX IF NOT EXISTS content_reviewer_idx    ON public.content (workspace_id, reviewer_id);
CREATE INDEX IF NOT EXISTS content_status_idx      ON public.content (workspace_id, status);
CREATE INDEX IF NOT EXISTS content_platforms_idx   ON public.content (workspace_id) WHERE cardinality(platforms) > 0;

-- =============================================
-- 5. RLS — role-aware policies (replaces publishing-era policies)
--    SELECT: all members; UPDATE: managers any, employees own assigned or review
-- =============================================
ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "content select admin manager" ON public.content;
DROP POLICY IF EXISTS "content select employee scope" ON public.content;
DROP POLICY IF EXISTS "content insert admin manager" ON public.content;
DROP POLICY IF EXISTS "content update admin manager" ON public.content;
DROP POLICY IF EXISTS "content update assigned employee" ON public.content;
DROP POLICY IF EXISTS "content delete admin manager" ON public.content;

-- SELECT: admin/manager see all workspace content
CREATE POLICY "content select admin manager" ON public.content
  FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- SELECT: employees see content they are assigned to or are reviewing
CREATE POLICY "content select employee scope" ON public.content
  FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND (
      assigned_to = auth.uid()
      OR reviewer_id = auth.uid()
    )
  );

-- INSERT: admin/manager only (content:create)
CREATE POLICY "content insert admin manager" ON public.content
  FOR INSERT
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- UPDATE: admin/manager any content
CREATE POLICY "content update admin manager" ON public.content
  FOR UPDATE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- UPDATE: employees update content assigned to them or they review
CREATE POLICY "content update assigned employee" ON public.content
  FOR UPDATE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND (
      assigned_to = auth.uid()
      OR reviewer_id = auth.uid()
    )
  )
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND (
      assigned_to = auth.uid()
      OR reviewer_id = auth.uid()
    )
  );

-- DELETE: admin/manager only
CREATE POLICY "content delete admin manager" ON public.content
  FOR DELETE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );
