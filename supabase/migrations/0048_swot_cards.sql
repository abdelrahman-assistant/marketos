-- 0048: SWOT module foundation
-- Visual 2x2 SWOT board: cards per category, priority, owner, tags, notes.
-- Soft deletes (deleted_at) + order_num for manual drag ordering.
-- Run in Supabase SQL editor. RLS reuses user_has_workspace_access().

-- =============================================
-- 1. swot_cards table
-- =============================================
CREATE TABLE IF NOT EXISTS public.swot_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('strengths', 'weaknesses', 'opportunities', 'threats')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  notes TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  order_num INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS swot_cards_board_idx ON public.swot_cards (workspace_id, category, deleted_at);
CREATE INDEX IF NOT EXISTS swot_cards_recent_idx ON public.swot_cards (workspace_id, updated_at DESC);

-- =============================================
-- 2. updated_at trigger
-- =============================================
CREATE OR REPLACE FUNCTION public.set_swot_cards_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS swot_cards_set_updated_at ON public.swot_cards;
CREATE TRIGGER swot_cards_set_updated_at
  BEFORE UPDATE ON public.swot_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.set_swot_cards_updated_at();

-- =============================================
-- 3. RLS: members can view, editors can manage
-- =============================================
ALTER TABLE public.swot_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view swot cards" ON public.swot_cards;
CREATE POLICY "Members can view swot cards" ON public.swot_cards
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "Editors can create swot cards" ON public.swot_cards;
CREATE POLICY "Editors can create swot cards" ON public.swot_cards
  FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

DROP POLICY IF EXISTS "Editors can update swot cards" ON public.swot_cards;
CREATE POLICY "Editors can update swot cards" ON public.swot_cards
  FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'))
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

DROP POLICY IF EXISTS "Editors can delete swot cards" ON public.swot_cards;
CREATE POLICY "Editors can delete swot cards" ON public.swot_cards
  FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));
