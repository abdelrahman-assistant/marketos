-- Idempotent: adds the tables the project needs that are NOT guaranteed to
-- exist from the consolidated migration. The only genuinely new table from
-- recent work is `fcm_tokens` (FCM Web Push). Safe to run many times.
--
-- NOTE: the project's base tables (workspaces, profiles, plans, campaigns,
-- subscriptions, strategy, workspace_members, ...) already exist in the live
-- database. They were lost from the repo's consolidated migration file but are
-- present in the running DB, so they are NOT recreated here.
--
-- Apply with: ./scripts/add-new-tables.sh [local|remote]

CREATE TABLE IF NOT EXISTS public.fcm_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, token)
);

ALTER TABLE public.fcm_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fcm_tokens_select_own" ON public.fcm_tokens;
CREATE POLICY "fcm_tokens_select_own" ON public.fcm_tokens
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "fcm_tokens_insert_own" ON public.fcm_tokens;
CREATE POLICY "fcm_tokens_insert_own" ON public.fcm_tokens
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "fcm_tokens_delete_own" ON public.fcm_tokens;
CREATE POLICY "fcm_tokens_delete_own" ON public.fcm_tokens
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_fcm_tokens_user ON public.fcm_tokens(user_id);
