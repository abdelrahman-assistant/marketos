-- Strategy Studio: multiple strategies per workspace + rich document content
-- Run this in Supabase SQL editor

-- Allow more than one strategy per workspace
ALTER TABLE public.strategy DROP CONSTRAINT IF EXISTS strategy_workspace_id_key;

-- New Studio fields
ALTER TABLE public.strategy
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS content JSONB,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS emoji TEXT NOT NULL DEFAULT '🎯',
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS strategy_workspace_idx ON public.strategy (workspace_id);
CREATE INDEX IF NOT EXISTS strategy_status_idx ON public.strategy (workspace_id, status);

-- Version history
CREATE TABLE IF NOT EXISTS public.strategy_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID NOT NULL REFERENCES public.strategy(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS strategy_versions_strategy_idx ON public.strategy_versions (strategy_id, version DESC);

ALTER TABLE public.strategy_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view strategy versions in owned workspaces"
  ON public.strategy_versions FOR SELECT
  USING (
    strategy_id IN (
      SELECT id FROM public.strategy
      WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Users can insert strategy versions in owned workspaces"
  ON public.strategy_versions FOR INSERT
  WITH CHECK (
    strategy_id IN (
      SELECT id FROM public.strategy
      WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );
