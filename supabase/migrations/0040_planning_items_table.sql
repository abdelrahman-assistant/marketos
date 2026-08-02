-- Planning items table for content planning spreadsheet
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
