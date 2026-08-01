-- 0018: Suspended state for workspaces (timestamp-based, like deleted_at)
alter table public.workspaces add column if not exists suspended_at timestamptz;
