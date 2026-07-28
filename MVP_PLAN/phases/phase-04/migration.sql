-- Strategy table for Phase 04
-- Run this in Supabase SQL editor

CREATE TABLE public.strategy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID UNIQUE NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  goals JSONB DEFAULT '{}'::jsonb,
  audience JSONB DEFAULT '{}'::jsonb,
  brand_voice JSONB DEFAULT '{}'::jsonb,
  content_pillars JSONB DEFAULT '[]'::jsonb,
  competitors JSONB DEFAULT '[]'::jsonb,
  is_complete BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.strategy ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view strategy in owned workspaces"
  ON public.strategy FOR SELECT
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can insert strategy in owned workspaces"
  ON public.strategy FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can update strategy in owned workspaces"
  ON public.strategy FOR UPDATE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
