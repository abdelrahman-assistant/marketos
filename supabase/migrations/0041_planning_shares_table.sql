-- Planning share links for public sharing (one link per workspace planning sheet)
CREATE TABLE IF NOT EXISTS public.planning_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  public_id VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  revoked_at TIMESTAMPTZ,
  PRIMARY KEY (id),
  CONSTRAINT fk_planning_shares_workspace FOREIGN KEY (workspace_id) REFERENCES public.workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_planning_shares_user FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS planning_shares_public_id_idx ON public.planning_shares (public_id);
CREATE INDEX IF NOT EXISTS planning_shares_workspace_idx ON public.planning_shares (workspace_id);
CREATE INDEX IF NOT EXISTS planning_shares_revoked_idx ON public.planning_shares (revoked_at);

ALTER TABLE public.planning_shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Planning shares are readable by owner" ON public.planning_shares;
DROP POLICY IF EXISTS "Planning shares can be created by owner" ON public.planning_shares;
DROP POLICY IF EXISTS "Planning shares can be updated by owner" ON public.planning_shares;
DROP POLICY IF EXISTS "Planning shares can be deleted by owner" ON public.planning_shares;

CREATE POLICY "Planning shares are readable by owner"
  ON public.planning_shares FOR SELECT
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Planning shares can be created by owner"
  ON public.planning_shares FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Planning shares can be updated by owner"
  ON public.planning_shares FOR UPDATE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Planning shares can be deleted by owner"
  ON public.planning_shares FOR DELETE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
