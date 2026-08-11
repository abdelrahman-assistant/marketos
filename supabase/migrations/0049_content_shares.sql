-- Content share links for public view-only presentation (one link per content piece)
CREATE TABLE IF NOT EXISTS public.content_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL,
  public_id VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  revoked_at TIMESTAMPTZ,
  PRIMARY KEY (id),
  CONSTRAINT fk_content_shares_content FOREIGN KEY (content_id) REFERENCES public.content(id) ON DELETE CASCADE,
  CONSTRAINT fk_content_shares_user FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS content_shares_public_id_idx ON public.content_shares (public_id);
CREATE INDEX IF NOT EXISTS content_shares_content_idx ON public.content_shares (content_id);
CREATE INDEX IF NOT EXISTS content_shares_revoked_idx ON public.content_shares (revoked_at);

ALTER TABLE public.content_shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Content shares are readable by workspace owner" ON public.content_shares;
DROP POLICY IF EXISTS "Content shares can be created by workspace owner" ON public.content_shares;
DROP POLICY IF EXISTS "Content shares can be updated by workspace owner" ON public.content_shares;
DROP POLICY IF EXISTS "Content shares can be deleted by workspace owner" ON public.content_shares;

CREATE POLICY "Content shares are readable by workspace owner"
  ON public.content_shares FOR SELECT
  USING (
    content_id IN (
      SELECT c.id FROM public.content c
      WHERE c.workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Content shares can be created by workspace owner"
  ON public.content_shares FOR INSERT
  WITH CHECK (
    content_id IN (
      SELECT c.id FROM public.content c
      WHERE c.workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Content shares can be updated by workspace owner"
  ON public.content_shares FOR UPDATE
  USING (
    content_id IN (
      SELECT c.id FROM public.content c
      WHERE c.workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Content shares can be deleted by workspace owner"
  ON public.content_shares FOR DELETE
  USING (
    content_id IN (
      SELECT c.id FROM public.content c
      WHERE c.workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );