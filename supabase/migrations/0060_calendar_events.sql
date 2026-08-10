-- 0060: Phase 06 — Calendar events (meetings + custom events)
-- Workspace-scoped manual events shown on the Marketing Calendar.
-- Employees can create/edit their own; managers manage all. Members can view.
-- Run in Supabase SQL editor.

CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('meeting', 'custom')),
  title TEXT NOT NULL CHECK (length(btrim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  all_day BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS calendar_events_workspace_idx ON public.calendar_events (workspace_id);
CREATE INDEX IF NOT EXISTS calendar_events_date_idx ON public.calendar_events (workspace_id, start_date) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS calendar_events_deleted_idx ON public.calendar_events (deleted_at);

-- =============================================
-- updated_at trigger
-- =============================================
CREATE OR REPLACE FUNCTION public.set_calendar_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS calendar_events_set_updated_at ON public.calendar_events;
CREATE TRIGGER calendar_events_set_updated_at
  BEFORE UPDATE ON public.calendar_events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_calendar_events_updated_at();

-- =============================================
-- RLS: members view; managers manage all;
--    employees can create and manage their own
-- =============================================
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view calendar events" ON public.calendar_events;
CREATE POLICY "Members can view calendar events" ON public.calendar_events
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "Members can create calendar events" ON public.calendar_events;
CREATE POLICY "Members can create calendar events" ON public.calendar_events
  FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "Managers can manage calendar events" ON public.calendar_events;
CREATE POLICY "Managers can manage calendar events" ON public.calendar_events
  FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'manager'))
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'manager'));

DROP POLICY IF EXISTS "Creators can manage their calendar events" ON public.calendar_events;
CREATE POLICY "Creators can manage their calendar events" ON public.calendar_events
  FOR UPDATE
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Managers can delete calendar events" ON public.calendar_events;
CREATE POLICY "Managers can delete calendar events" ON public.calendar_events
  FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'manager'));

DROP POLICY IF EXISTS "Creators can delete their calendar events" ON public.calendar_events;
CREATE POLICY "Creators can delete their calendar events" ON public.calendar_events
  FOR DELETE
  USING (created_by = auth.uid());
