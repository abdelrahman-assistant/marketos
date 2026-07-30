-- 0026: Fix infinite recursion in workspace_members RLS policies
-- The original policies queried workspace_members inside their own USING clause,
-- causing infinite recursion. Use the SECURITY DEFINER function instead.

drop policy if exists "Members can view workspace members" on public.workspace_members;
create policy "Members can view workspace members" on public.workspace_members
  for select
  using (public.user_has_workspace_access(workspace_id, 'viewer'));

drop policy if exists "Owners can manage workspace members" on public.workspace_members;
create policy "Owners can manage workspace members" on public.workspace_members
  for all
  using (public.user_has_workspace_access(workspace_id, 'owner'));

-- Also add a platform admin bypass so admins can see all members
drop policy if exists "Platform admins can read all workspace_members" on public.workspace_members;
create policy "Platform admins can read all workspace_members" on public.workspace_members
  for select
  using ((select public.is_platform_admin()));

drop policy if exists "Platform admins can manage workspace_members" on public.workspace_members;
create policy "Platform admins can manage workspace_members" on public.workspace_members
  for all
  using ((select public.is_platform_admin()));
