-- 0054: Restore missing workspaces columns
-- The remote workspaces table was originally created without logo_url/brand_name;
-- the application (workspace directory, strategy shares, planning shares) queries both.

alter table public.workspaces add column if not exists logo_url text;
alter table public.workspaces add column if not exists brand_name text;