-- 0053: Workspace branding fields and archived status
-- Adds optional branding/copy fields plus a distinct "archived" state.
-- (suspended_at = paused, archived_at = archived, deleted_at = trash — three separate states)

alter table public.workspaces add column if not exists description text;
alter table public.workspaces add column if not exists theme_color text;
alter table public.workspaces add column if not exists archived_at timestamptz;