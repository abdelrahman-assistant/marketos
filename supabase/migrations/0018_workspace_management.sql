-- 0018: Workspace Management CRUD for Platform Owner
-- Run in Supabase SQL Editor

-- 1. Platform admins table (role-based, not email-based)
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id),
  created_at timestamptz not null default now()
);

-- 2. Suspended state for workspaces (timestamp-based, like deleted_at)
alter table public.workspaces add column if not exists suspended_at timestamptz;

-- 3. Platform admin check function (replaces email-based checks)
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;

-- 4. RLS policies (is_platform_admin must exist first; it's SECURITY DEFINER
-- so it bypasses RLS — no circular recursion)
alter table public.platform_admins enable row level security;

drop policy if exists "Platform admins can read" on public.platform_admins;
create policy "Platform admins can read" on public.platform_admins
  for select
  using (
    (select public.is_platform_admin())
  );

-- RLS policy: platform admins can read all workspaces
-- Needed so Server Actions using the regular client can query cross-workspace
drop policy if exists "Platform admins full access" on public.workspaces;
create policy "Platform admins full access" on public.workspaces
  for all
  using (
    (select public.is_platform_admin())
  );

-- 5. Workspace list RPC with search, filter, sort, pagination
-- MVP-TODO: Last Activity is derived from content. Replace with Activity Log when available.
drop function if exists public.admin_get_workspaces_list;

create or replace function public.admin_get_workspaces_list(
  p_search text default '',
  p_status text default 'all',
  p_plan text default 'all',
  p_sort text default 'created_at',
  p_order text default 'desc',
  p_page int default 1,
  p_page_size int default 20
)
returns table (
  id uuid,
  name text,
  owner_email text,
  owner_name text,
  member_count bigint,
  content_count bigint,
  plan text,
  status text,
  created_at timestamptz,
  activity_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
as $$
declare
  v_offset int := (p_page - 1) * p_page_size;
  v_total bigint;
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  -- Count total matching rows before pagination
  select count(*) into v_total
  from public.workspaces w
  where
    (p_search = '' or w.name ilike '%' || p_search || '%')
    and (
      p_status = 'all'
      or (p_status = 'active' and w.deleted_at is null and w.suspended_at is null)
      or (p_status = 'suspended' and w.suspended_at is not null)
      or (p_status = 'archived' and w.deleted_at is not null)
    )
    and (
      p_plan = 'all'
      or exists (
        select 1 from public.subscriptions s
        join public.plans pl on pl.id = s.plan_id
        where s.user_id = w.owner_id and s.status = 'active' and pl.name = p_plan
      )
    );

  return query
  select
    w.id,
    w.name,
    (select u.email::text from auth.users u where u.id = w.owner_id)::text,
    (select (u.raw_user_meta_data ->> 'display_name')::text from auth.users u where u.id = w.owner_id)::text,
    (select count(*)::bigint from public.workspace_members wm where wm.workspace_id = w.id and wm.accepted_at is not null and wm.role != 'owner')::bigint + 1::bigint,
    (select count(*)::bigint from public.content c where c.workspace_id = w.id and c.deleted_at is null)::bigint,
    coalesce((
      select pl.name from public.subscriptions s
      join public.plans pl on pl.id = s.plan_id
      where s.user_id = w.owner_id and s.status = 'active'
      limit 1
    ), 'Free')::text,
    case
      when w.deleted_at is not null then 'archived'
      when w.suspended_at is not null then 'suspended'
      else 'active'
    end::text,
    w.created_at,
    greatest(
      (select coalesce(max(c.updated_at), max(c.created_at), '1970-01-01'::timestamptz)
       from public.content c where c.workspace_id = w.id and c.deleted_at is null),
      w.updated_at,
      w.created_at
    )::timestamptz,
    v_total
  from public.workspaces w
  where
    (p_search = '' or w.name ilike '%' || p_search || '%')
    and (
      p_status = 'all'
      or (p_status = 'active' and w.deleted_at is null and w.suspended_at is null)
      or (p_status = 'suspended' and w.suspended_at is not null)
      or (p_status = 'archived' and w.deleted_at is not null)
    )
    and (
      p_plan = 'all'
      or exists (
        select 1 from public.subscriptions s
        join public.plans pl on pl.id = s.plan_id
        where s.user_id = w.owner_id and s.status = 'active' and pl.name = p_plan
      )
    )
  order by
    case when p_sort = 'name' and p_order = 'asc' then w.name end asc,
    case when p_sort = 'name' and p_order = 'desc' then w.name end desc,
    case when p_sort = 'owner' and p_order = 'asc'
      then (select u.email::text from auth.users u where u.id = w.owner_id) end asc,
    case when p_sort = 'owner' and p_order = 'desc'
      then (select u.email::text from auth.users u where u.id = w.owner_id) end desc,
    case when p_sort = 'plan' and p_order = 'asc'
      then coalesce((select pl.name from public.subscriptions s
        join public.plans pl on pl.id = s.plan_id
        where s.user_id = w.owner_id and s.status = 'active' limit 1), 'Free') end asc,
    case when p_sort = 'plan' and p_order = 'desc'
      then coalesce((select pl.name from public.subscriptions s
        join public.plans pl on pl.id = s.plan_id
        where s.user_id = w.owner_id and s.status = 'active' limit 1), 'Free') end desc,
    case when p_sort = 'status' and p_order = 'asc'
      then case when w.deleted_at is not null then 3 when w.suspended_at is not null then 2 else 1 end end asc,
    case when p_sort = 'status' and p_order = 'desc'
      then case when w.deleted_at is not null then 3 when w.suspended_at is not null then 2 else 1 end end desc,
    case when p_sort = 'activity' and p_order = 'asc'
      then greatest(
        (select coalesce(max(c.updated_at), max(c.created_at), '1970-01-01'::timestamptz)
         from public.content c where c.workspace_id = w.id and c.deleted_at is null),
        w.updated_at, w.created_at
      ) end asc,
    case when p_sort = 'activity' and p_order = 'desc'
      then greatest(
        (select coalesce(max(c.updated_at), max(c.created_at), '1970-01-01'::timestamptz)
         from public.content c where c.workspace_id = w.id and c.deleted_at is null),
        w.updated_at, w.created_at
      ) end desc,
    w.created_at desc
  limit p_page_size
  offset v_offset;
end;
$$;

-- 6. Workspace detail RPC (single workspace with full info)
drop function if exists public.admin_get_workspace_detail;

create or replace function public.admin_get_workspace_detail(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
as $$
declare
  v_result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  select jsonb_build_object(
    'id', w.id,
    'name', w.name,
    'owner_id', w.owner_id,
    'owner_email', (select u.email::text from auth.users u where u.id = w.owner_id),
    'owner_name', (select (u.raw_user_meta_data ->> 'display_name')::text from auth.users u where u.id = w.owner_id),
    'suspended_at', w.suspended_at,
    'deleted_at', w.deleted_at,
    'status', case when w.deleted_at is not null then 'archived' when w.suspended_at is not null then 'suspended' else 'active' end,
    'created_at', w.created_at,
    'updated_at', w.updated_at,
    -- MVP-TODO: Replace with Activity Log when available
    'activity_at', greatest(
      (select coalesce(max(c.updated_at), max(c.created_at), '1970-01-01'::timestamptz)
       from public.content c where c.workspace_id = w.id and c.deleted_at is null),
      w.updated_at, w.created_at
    ),
    'plan', coalesce((
      select pl.name from public.subscriptions s
      join public.plans pl on pl.id = s.plan_id
      where s.user_id = w.owner_id and s.status = 'active'
      limit 1
    ), 'Free'),
    'plan_price', coalesce((
      select pl.price_egp from public.subscriptions s
      join public.plans pl on pl.id = s.plan_id
      where s.user_id = w.owner_id and s.status = 'active'
      limit 1
    ), 0)::int,
    'member_count', (select count(*)::int + 1 from public.workspace_members wm where wm.workspace_id = w.id and wm.accepted_at is not null),
    'content_count', (select count(*)::int from public.content c where c.workspace_id = w.id and c.deleted_at is null),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', wm.id,
        'user_id', wm.user_id,
        'email', wm.email,
        'role', wm.role,
        'accepted', wm.accepted_at is not null,
        'invited_at', wm.invited_at,
        'accepted_at', wm.accepted_at
      ) order by wm.invited_at desc)
      from public.workspace_members wm
      where wm.workspace_id = w.id
    ), '[]'::jsonb),
    'recent_content', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', left(c.title, 100),
        'status', c.status,
        'platform', c.platform,
        'updated_at', c.updated_at,
        'created_at', c.created_at
      ) order by c.updated_at desc)
      from public.content c
      where c.workspace_id = w.id and c.deleted_at is null
      limit 10
    ), '[]'::jsonb)
  ) into v_result
  from public.workspaces w
  where w.id = p_id;

  return v_result;
end;
$$;

-- 7. Find user by email (for workspace creation owner lookup)
create or replace function public.admin_find_user_by_email(p_email text)
returns jsonb
language plpgsql
stable
security definer
as $$
declare
  v_result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  select jsonb_build_object('id', id, 'email', email)
  into v_result
  from auth.users
  where email = p_email;

  return v_result;
end;
$$;

-- 8. Backfill old admin RPCs to use role-based check instead of email
-- This means old pages will also work with any platform admin
create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
as $$
  select public.is_platform_admin();
$$;

-- Note: After running this migration, insert the current owner:
-- insert into public.platform_admins (user_id)
-- select id from auth.users where email = 'owner@marketos.com'
-- on conflict do nothing;
