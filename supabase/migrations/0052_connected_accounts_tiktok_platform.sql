-- 0052: Add 'tiktok' to connected_accounts.platform constraint

-- Drop any existing platform check constraint on connected_accounts,
-- regardless of how it was auto-named when created.
DO $$
DECLARE
  conname text;
BEGIN
  FOR conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'connected_accounts'
      AND c.contype = 'c'
      AND c.conname LIKE 'connected_accounts_platform_check%'
  LOOP
    EXECUTE format('ALTER TABLE public.connected_accounts DROP CONSTRAINT %I', conname);
  END LOOP;
END $$;

ALTER TABLE public.connected_accounts
  ADD CONSTRAINT connected_accounts_platform_check
  CHECK (platform IN ('facebook', 'instagram', 'x', 'tiktok'));