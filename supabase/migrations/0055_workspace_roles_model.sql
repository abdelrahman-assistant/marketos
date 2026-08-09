-- 0055: Phase 03 — Team Roles + Members
-- Replaces the old role model (owner / editor / viewer) with the new
-- Admin (organization) / Manager (workspace) / Employee (workspace) hierarchy.

-- 1. Normalize roles
alter table public.workspace_members
  drop constraint if exists workspace_members_role_check;

update public.workspace_members set role = 'admin' where role = 'owner';
update public.workspace_members set role = 'manager' where role = 'editor';
update public.workspace_members set role = 'employee' where role = 'viewer';

alter table public.workspace_members
  alter column role set default 'manager',
  add constraint workspace_members_role_check
  check (role in ('admin', 'manager', 'employee'));

-- 2. Track who invited each member (audit + permission checks)
alter table public.workspace_members
  add column if not exists invited_by uuid references auth.users(id) on delete set null;

-- 3. Backfill: every workspace owner becomes an Admin member of their workspace
insert into public.workspace_members (workspace_id, user_id, role, email, invited_at, accepted_at)
select w.id, w.owner_id, 'admin', u.email, w.created_at, w.created_at
from public.workspaces w
join auth.users u on u.id = w.owner_id
where w.deleted_at is null
on conflict (workspace_id, user_id) do nothing;

-- 4. Update access function to understand the new roles
--    (keeps accepting legacy 'viewer'/'editor'/'owner' values so existing
--     policies and call sites keep working during the transition)
create or replace function public.user_has_workspace_access(ws_id uuid, min_role text default 'viewer')
returns boolean
language plpgsql
security definer
as $$
begin
  return exists (
    select 1
    from public.workspace_members
    where workspace_id = ws_id
      and user_id = auth.uid()
      and accepted_at is not null
      and (
        min_role in ('viewer', 'employee', 'any') or
        (min_role in ('editor', 'manager') and role in ('manager', 'admin')) or
        (min_role in ('owner', 'admin') and role = 'admin')
      )
  )
  or exists (
    select 1
    from public.workspaces
    where id = ws_id and owner_id = auth.uid()
  );
end;
$$;

-- 5. RLS policies — members can view; admins and managers can manage members
drop policy if exists "Members can view workspace members" on public.workspace_members;
create policy "Members can view workspace members" on public.workspace_members
  for select
  using (public.user_has_workspace_access(workspace_id, 'viewer'));

drop policy if exists "Owners can manage workspace members" on public.workspace_members;
create policy "Admins and managers can manage workspace members" on public.workspace_members
  for all
  using (public.user_has_workspace_access(workspace_id, 'manager'))
  with check (public.user_has_workspace_access(workspace_id, 'manager'));