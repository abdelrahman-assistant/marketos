CREATE TABLE IF NOT EXISTS public.shared_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shared_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage shared links in owned workspaces"
  ON public.shared_links FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Anyone can read active shared links"
  ON public.shared_links FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "Content is readable via active share links"
  ON public.content FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.shared_links
      WHERE shared_links.workspace_id = content.workspace_id
      AND shared_links.is_active = TRUE
    )
  );
