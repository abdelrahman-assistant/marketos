-- Rework planning shares to be per-document (each planning file has its own link)
CREATE TABLE IF NOT EXISTS public.planning_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  document_id UUID,
  public_id VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  revoked_at TIMESTAMPTZ,
  PRIMARY KEY (id),
  CONSTRAINT fk_planning_shares_document FOREIGN KEY (document_id) REFERENCES public.planning_documents(id) ON DELETE CASCADE,
  CONSTRAINT fk_planning_shares_user FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Normalize old workspace-level shares (from 0041) to document-level
ALTER TABLE public.planning_shares ADD COLUMN IF NOT EXISTS document_id UUID;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'planning_shares' AND column_name = 'workspace_id'
  ) THEN
    UPDATE public.planning_shares s
    SET document_id = (
      SELECT pi.document_id FROM public.planning_items pi
      WHERE pi.workspace_id = s.workspace_id LIMIT 1
    )
    WHERE s.document_id IS NULL AND EXISTS (
      SELECT 1 FROM public.planning_items pi WHERE pi.workspace_id = s.workspace_id
    );
  END IF;
END $$;

ALTER TABLE public.planning_shares DROP COLUMN IF EXISTS workspace_id;

CREATE INDEX IF NOT EXISTS planning_shares_public_id_idx ON public.planning_shares (public_id);
CREATE INDEX IF NOT EXISTS planning_shares_document_idx ON public.planning_shares (document_id);
CREATE INDEX IF NOT EXISTS planning_shares_revoked_idx ON public.planning_shares (revoked_at);

ALTER TABLE public.planning_shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Planning shares are readable by owner" ON public.planning_shares;
DROP POLICY IF EXISTS "Planning shares can be created by owner" ON public.planning_shares;
DROP POLICY IF EXISTS "Planning shares can be updated by owner" ON public.planning_shares;
DROP POLICY IF EXISTS "Planning shares can be deleted by owner" ON public.planning_shares;

CREATE POLICY "Planning shares are readable by owner"
  ON public.planning_shares FOR SELECT
  USING (
    document_id IN (
      SELECT id FROM public.planning_documents
      WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Planning shares can be created by owner"
  ON public.planning_shares FOR INSERT
  WITH CHECK (
    document_id IN (
      SELECT id FROM public.planning_documents
      WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Planning shares can be updated by owner"
  ON public.planning_shares FOR UPDATE
  USING (
    document_id IN (
      SELECT id FROM public.planning_documents
      WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );

CREATE POLICY "Planning shares can be deleted by owner"
  ON public.planning_shares FOR DELETE
  USING (
    document_id IN (
      SELECT id FROM public.planning_documents
      WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
    )
  );
