-- 0021: Publishing foundation — publish_logs table, RLS, indexes, token_expires_at

ALTER TABLE public.connected_accounts
  ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ;

-- Ensure publish_logs table exists
CREATE TABLE IF NOT EXISTS public.publish_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES public.content(id) ON DELETE CASCADE,
  connected_account_id UUID NOT NULL REFERENCES public.connected_accounts(id),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'publishing', 'published', 'failed')),
  platform_post_id TEXT,
  platform_post_url TEXT,
  error_message TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

-- RLS on connected_accounts
ALTER TABLE public.connected_accounts ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "connected_accounts_select" ON public.connected_accounts
    FOR SELECT USING (
      workspace_id IN (
        SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "connected_accounts_insert" ON public.connected_accounts
    FOR INSERT WITH CHECK (
      workspace_id IN (
        SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner')
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "connected_accounts_update" ON public.connected_accounts
    FOR UPDATE USING (
      workspace_id IN (
        SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner')
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "connected_accounts_delete" ON public.connected_accounts
    FOR DELETE USING (
      workspace_id IN (
        SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role IN ('owner')
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- RLS on publish_logs
ALTER TABLE public.publish_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "publish_logs_select" ON public.publish_logs
    FOR SELECT USING (
      content_id IN (
        SELECT id FROM public.content WHERE workspace_id IN (
          SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
        )
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "publish_logs_insert" ON public.publish_logs
    FOR INSERT WITH CHECK (
      content_id IN (
        SELECT id FROM public.content WHERE workspace_id IN (
          SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
        )
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "publish_logs_update" ON public.publish_logs
    FOR UPDATE USING (
      content_id IN (
        SELECT id FROM public.content WHERE workspace_id IN (
          SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
        )
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_content_scheduled_publish ON public.content(workspace_id, scheduled_at, status) WHERE status = 'scheduled' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_publish_logs_content ON public.publish_logs(content_id);
CREATE INDEX IF NOT EXISTS idx_publish_logs_status ON public.publish_logs(status);
