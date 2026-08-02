-- Planning documents: a library of planning files, each with its own spreadsheet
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
