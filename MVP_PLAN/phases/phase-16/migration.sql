-- Phase 16 — Team Features
-- Run this in Supabase SQL editor after all prior migrations

-- 1. Workspace Members table
CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'editor', 'viewer')),
  invite_token TEXT UNIQUE DEFAULT gen_random_uuid()::text,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  UNIQUE(workspace_id, user_id)
);

ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

-- Members can view members of workspaces they belong to (or own)
CREATE POLICY "Members can view workspace members"
  ON public.workspace_members FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND accepted_at IS NOT NULL
    )
    OR workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
    )
  );

-- Owners can manage workspace members
CREATE POLICY "Owners can manage workspace members"
  ON public.workspace_members FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    OR workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role = 'owner' AND accepted_at IS NOT NULL
    )
  );

-- 2. Backfill existing owners as members
INSERT INTO public.workspace_members (workspace_id, user_id, role, accepted_at)
SELECT id, owner_id, 'owner', now()
FROM public.workspaces
WHERE owner_id IS NOT NULL
ON CONFLICT (workspace_id, user_id) DO NOTHING;

-- 3. Helper function for role-based access checks
CREATE OR REPLACE FUNCTION public.user_has_workspace_access(ws_id UUID, min_role TEXT DEFAULT 'viewer')
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND accepted_at IS NOT NULL
      AND (
        (min_role = 'viewer') OR
        (min_role = 'editor' AND role IN ('editor', 'owner')) OR
        (min_role = 'owner' AND role = 'owner')
      )
  )
  OR EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = ws_id AND owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Update RLS on all existing tables

-- 4a. workspaces — owner access preserved, members get view
DROP POLICY IF EXISTS "Users can view own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can create workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can update own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can delete own workspaces" ON public.workspaces;

CREATE POLICY "Members can view workspaces"
  ON public.workspaces FOR SELECT
  USING (public.user_has_workspace_access(id, 'viewer'));

CREATE POLICY "Owner can create workspaces"
  ON public.workspaces FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owner can update workspaces"
  ON public.workspaces FOR UPDATE
  USING (public.user_has_workspace_access(id, 'owner'));

CREATE POLICY "Owner can delete workspaces"
  ON public.workspaces FOR DELETE
  USING (public.user_has_workspace_access(id, 'owner'));

-- 4b. content
DROP POLICY IF EXISTS "Users can view content in owned workspaces" ON public.content;
DROP POLICY IF EXISTS "Users can insert content in owned workspaces" ON public.content;
DROP POLICY IF EXISTS "Users can update content in owned workspaces" ON public.content;
DROP POLICY IF EXISTS "Users can soft-delete content in owned workspaces" ON public.content;
-- Preserve the cross-table policy for share links
DROP POLICY IF EXISTS "Content is readable via active share links" ON public.content;

CREATE POLICY "Members can view content"
  ON public.content FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    OR EXISTS (
      SELECT 1 FROM public.shared_links
      WHERE shared_links.workspace_id = content.workspace_id
      AND shared_links.is_active = TRUE
    )
  );

CREATE POLICY "Editors can insert content"
  ON public.content FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can update content"
  ON public.content FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can soft-delete content"
  ON public.content FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

-- 4c. strategy
DROP POLICY IF EXISTS "Users can view strategy in owned workspaces" ON public.strategy;
DROP POLICY IF EXISTS "Users can insert strategy in owned workspaces" ON public.strategy;
DROP POLICY IF EXISTS "Users can update strategy in owned workspaces" ON public.strategy;

CREATE POLICY "Members can view strategy"
  ON public.strategy FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

CREATE POLICY "Editors can insert strategy"
  ON public.strategy FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can update strategy"
  ON public.strategy FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

-- 4d. campaigns
DROP POLICY IF EXISTS "Users can CRUD campaigns in owned workspaces" ON public.campaigns;

CREATE POLICY "Members can view campaigns"
  ON public.campaigns FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

CREATE POLICY "Editors can insert campaigns"
  ON public.campaigns FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can update campaigns"
  ON public.campaigns FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can delete campaigns"
  ON public.campaigns FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

-- 4e. media
DROP POLICY IF EXISTS "Users can CRUD media in owned workspaces" ON public.media;

CREATE POLICY "Members can view media"
  ON public.media FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

CREATE POLICY "Editors can insert media"
  ON public.media FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can update media"
  ON public.media FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

CREATE POLICY "Editors can delete media"
  ON public.media FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

-- 4f. connected_accounts — owner only (sensitive credentials)
DROP POLICY IF EXISTS "Users can manage connected accounts in owned workspaces" ON public.connected_accounts;

CREATE POLICY "Members can view connected accounts"
  ON public.connected_accounts FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

CREATE POLICY "Owner can manage connected accounts"
  ON public.connected_accounts FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'owner'));

CREATE POLICY "Owner can update connected accounts"
  ON public.connected_accounts FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'owner'));

CREATE POLICY "Owner can delete connected accounts"
  ON public.connected_accounts FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'owner'));

-- 4g. publish_logs
DROP POLICY IF EXISTS "Users can view publish logs in owned workspaces" ON public.publish_logs;
DROP POLICY IF EXISTS "Users can insert publish logs" ON public.publish_logs;
DROP POLICY IF EXISTS "Users can update publish logs" ON public.publish_logs;

CREATE POLICY "Members can view publish logs"
  ON public.publish_logs FOR SELECT
  USING (
    content_id IN (
      SELECT id FROM public.content WHERE public.user_has_workspace_access(workspace_id, 'viewer')
    )
  );

CREATE POLICY "Editors can insert publish logs"
  ON public.publish_logs FOR INSERT
  WITH CHECK (
    content_id IN (
      SELECT id FROM public.content WHERE public.user_has_workspace_access(workspace_id, 'editor')
    )
  );

CREATE POLICY "Editors can update publish logs"
  ON public.publish_logs FOR UPDATE
  USING (
    content_id IN (
      SELECT id FROM public.content WHERE public.user_has_workspace_access(workspace_id, 'editor')
    )
  );

-- 4h. shared_links — owner only for management, public for active links
DROP POLICY IF EXISTS "Users can manage shared links in owned workspaces" ON public.shared_links;
-- Preserve the public read policy
DROP POLICY IF EXISTS "Anyone can read active shared links" ON public.shared_links;

CREATE POLICY "Anyone can read active shared links"
  ON public.shared_links FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "Owner can manage shared links"
  ON public.shared_links FOR ALL
  USING (public.user_has_workspace_access(workspace_id, 'owner'));

-- 4i. referrals (no change — already uses workspace subquery)
-- 4j. analytics_cache
DROP POLICY IF EXISTS "Users can CRUD analytics cache in owned workspaces" ON public.analytics_cache;

CREATE POLICY "Members can view analytics cache"
  ON public.analytics_cache FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

CREATE POLICY "Editors can manage analytics cache"
  ON public.analytics_cache FOR ALL
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace_id ON public.workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user_id ON public.workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_invite_token ON public.workspace_members(invite_token);
