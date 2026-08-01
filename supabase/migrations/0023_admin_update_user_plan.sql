-- 0023: Add missing audit column to subscriptions
alter table public.subscriptions add column if not exists updated_at timestamptz;
