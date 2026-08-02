-- Consolidated planning migrations (0040–0043 merged into one re-runnable script)
-- Run this whole file in the Supabase SQL editor. Safe to re-run.

-- ============================================================
-- 0040: Planning items table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.planning_items (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  week VARCHAR(50) NOT NULL DEFAULT '',
  planned_date TIMESTAMPTZ,
  platform VARCHAR(50) NOT NULL DEFAULT 'instagram',
  content_type VARCHAR(50) NOT NULL DEFAULT 'post',
  topic TEXT NOT NULL DEFAULT '',
  goal TEXT NOT NULL DEFAULT '',
  content_pillar TEXT NOT NULL DEFAULT '',
  campaign TEXT,
  cta TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'planning',
  notes TEXT,
  content_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  PRIMARY KEY (id),
  CONSTRAINT fk_planning_items_workspace FOREIGN KEY (workspace_id) REFERENCES public.workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_planning_items_content FOREIGN KEY (content_id) REFERENCES public.content(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS planning_items_workspace_idx ON public.planning_items (workspace_id);
CREATE INDEX IF NOT EXISTS planning_items_deleted_idx ON public.planning_items (deleted_at);
CREATE INDEX IF NOT EXISTS planning_items_status_idx ON public.planning_items (status);
CREATE INDEX IF NOT EXISTS planning_items_planned_date_idx ON public.planning_items (planned_date);
CREATE INDEX IF NOT EXISTS planning_items_content_idx ON public.planning_items (content_id);

ALTER TABLE public.planning_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Planning items are owned by workspace owner" ON public.planning_items;

CREATE POLICY "Planning items are owned by workspace owner"
  ON public.planning_items FOR ALL
  USING (workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid()));

-- ============================================================
-- 0042: Planning documents (library of planning files)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.planning_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  name TEXT NOT NULL DEFAULT 'Untitled plan',
  brand TEXT NOT NULL DEFAULT '',
  month INTEGER,
  year INTEGER,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#7C3AED',
  template TEXT NOT NULL DEFAULT 'blank',
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  owner_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  PRIMARY KEY (id),
  CONSTRAINT fk_planning_documents_workspace FOREIGN KEY (workspace_id) REFERENCES public.workspaces(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS planning_documents_workspace_idx ON public.planning_documents (workspace_id);
CREATE INDEX IF NOT EXISTS planning_documents_deleted_idx ON public.planning_documents (deleted_at);

ALTER TABLE public.planning_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Planning documents are owned by workspace owner" ON public.planning_documents;

CREATE POLICY "Planning documents are owned by workspace owner"
  ON public.planning_documents FOR ALL
  USING (workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid()));

-- Scope planning items to a document
ALTER TABLE public.planning_items ADD COLUMN IF NOT EXISTS document_id UUID;
ALTER TABLE public.planning_items DROP CONSTRAINT IF EXISTS fk_planning_items_document;
ALTER TABLE public.planning_items
  ADD CONSTRAINT fk_planning_items_document
  FOREIGN KEY (document_id) REFERENCES public.planning_documents(id) ON DELETE CASCADE;

-- Backfill: create a default document for any workspace that already has planning items
DO $$
DECLARE w RECORD;
BEGIN
  FOR w IN SELECT DISTINCT workspace_id FROM public.planning_items WHERE document_id IS NULL
  LOOP
    IF NOT EXISTS (SELECT 1 FROM public.planning_documents WHERE workspace_id = w.workspace_id) THEN
      INSERT INTO public.planning_documents (workspace_id, name, month, year)
      VALUES (w.workspace_id, 'Content Plan', EXTRACT(MONTH FROM now())::int, EXTRACT(YEAR FROM now())::int);
    END IF;
    UPDATE public.planning_items SET document_id = (
      SELECT id FROM public.planning_documents WHERE workspace_id = w.workspace_id LIMIT 1
    )
    WHERE workspace_id = w.workspace_id AND document_id IS NULL;
  END LOOP;
END $$;

ALTER TABLE public.planning_items ALTER COLUMN document_id SET NOT NULL;

-- ============================================================
-- 0043: Planning shares, document-level (supersedes 0041)
-- ============================================================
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

-- In case the table already exists from the old workspace-level 0041
ALTER TABLE public.planning_shares ADD COLUMN IF NOT EXISTS document_id UUID;

-- Normalize legacy workspace-level shares (from 0041) to document-level.
-- Only runs if the old workspace_id column still exists.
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
