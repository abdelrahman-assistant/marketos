-- 0019: Users Management CRUD for Platform Owner
-- Run in Supabase SQL Editor

-- 1. User profiles table (display_name sourced here, plus suspended state)
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

-- RLS: only platform admins can manage profiles
drop policy if exists "Platform admins full access" on public.user_profiles;
create policy "Platform admins full access" on public.user_profiles
  for all
  using (
    (select public.is_platform_admin())
  );

-- Backfill: create profiles for existing auth users
insert into public.user_profiles (user_id, display_name)
select id, raw_user_meta_data ->> 'display_name'
from auth.users
on conflict (user_id) do nothing;

-- 2. Users list RPC with search, filter, sort, pagination
drop function if exists public.admin_get_users_list;

create or replace function public.admin_get_users_list(
  p_search text default '',
  p_plan text default 'all',
  p_sort text default 'created_at',
  p_order text default 'desc',
  p_page int default 1,
  p_page_size int default 20
)
returns table (
  id uuid,
  email text,
  display_name text,
  workspace_count bigint,
  plan text,
  status text,
  created_at timestamptz,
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

  select count(*) into v_total
  from auth.users u
  left join public.user_profiles up on up.user_id = u.id
  where
    (p_search = '' or u.email ilike '%' || p_search || '%' or coalesce(up.display_name, u.raw_user_meta_data ->> 'display_name') ilike '%' || p_search || '%')
    and (
      p_plan = 'all'
      or coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = u.id and s.status = 'active' limit 1), 'Free') = p_plan
    );

  return query
  select
    u.id,
    u.email::text,
    coalesce(up.display_name, u.raw_user_meta_data ->> 'display_name')::text,
    coalesce((select count(*) from public.workspaces w where w.owner_id = u.id and w.deleted_at is null), 0)::bigint,
    coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = u.id and s.status = 'active' limit 1), 'Free')::text,
    case when up.suspended_at is not null then 'suspended' else 'active' end::text,
    u.created_at,
    v_total
  from auth.users u
  left join public.user_profiles up on up.user_id = u.id
  where
    (p_search = '' or u.email ilike '%' || p_search || '%' or coalesce(up.display_name, u.raw_user_meta_data ->> 'display_name') ilike '%' || p_search || '%')
    and (
      p_plan = 'all'
      or coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = u.id and s.status = 'active' limit 1), 'Free') = p_plan
    )
  order by
    case when p_sort = 'email' and p_order = 'asc' then u.email end asc,
    case when p_sort = 'email' and p_order = 'desc' then u.email end desc,
    case when p_sort = 'name' and p_order = 'asc' then coalesce(up.display_name, u.raw_user_meta_data ->> 'display_name') end asc,
    case when p_sort = 'name' and p_order = 'desc' then coalesce(up.display_name, u.raw_user_meta_data ->> 'display_name') end desc,
    case when p_sort = 'plan' and p_order = 'asc'
      then coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = u.id and s.status = 'active' limit 1), 'Free') end asc,
    case when p_sort = 'plan' and p_order = 'desc'
      then coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = u.id and s.status = 'active' limit 1), 'Free') end desc,
    case when p_sort = 'status' and p_order = 'asc' then case when up.suspended_at is not null then 2 else 1 end end asc,
    case when p_sort = 'status' and p_order = 'desc' then case when up.suspended_at is not null then 2 else 1 end end desc,
    case when p_sort = 'workspaces' and p_order = 'asc'
      then coalesce((select count(*) from public.workspaces w where w.owner_id = u.id and w.deleted_at is null), 0) end asc,
    case when p_sort = 'workspaces' and p_order = 'desc'
      then coalesce((select count(*) from public.workspaces w where w.owner_id = u.id and w.deleted_at is null), 0) end desc,
    u.created_at desc
  limit p_page_size
  offset v_offset;
end;
$$;

-- 3. User detail RPC
drop function if exists public.admin_get_user_detail;

create or replace function public.admin_get_user_detail(p_id uuid)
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
    'id', u.id,
    'email', u.email,
    'display_name', coalesce(up.display_name, u.raw_user_meta_data ->> 'display_name'),
    'phone', u.raw_user_meta_data ->> 'phone',
    'suspended_at', up.suspended_at,
    'status', case when up.suspended_at is not null then 'suspended' else 'active' end,
    'created_at', u.created_at,
    'last_sign_in_at', u.last_sign_in_at,
    'confirmed_at', u.confirmed_at,
    'plan', coalesce((
      select p.name from public.subscriptions s
      join public.plans p on p.id = s.plan_id
      where s.user_id = u.id and s.status = 'active'
      limit 1
    ), 'Free'),
    'plan_price', coalesce((
      select p.price_egp from public.subscriptions s
      join public.plans p on p.id = s.plan_id
      where s.user_id = u.id and s.status = 'active'
      limit 1
    ), 0)::int,
    'workspace_count', (select count(*)::int from public.workspaces w where w.owner_id = u.id and w.deleted_at is null),
    'workspaces', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', w.id,
        'name', w.name,
        'status', case when w.deleted_at is not null then 'archived' when w.suspended_at is not null then 'suspended' else 'active' end,
        'created_at', w.created_at
      ) order by w.created_at desc)
      from public.workspaces w
      where w.owner_id = u.id
    ), '[]'::jsonb)
  ) into v_result
  from auth.users u
  left join public.user_profiles up on up.user_id = u.id
  where u.id = p_id;

  return v_result;
end;
$$;

-- 4. Update user display name
drop function if exists public.admin_update_user;

create or replace function public.admin_update_user(p_id uuid, p_display_name text)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  insert into public.user_profiles (user_id, display_name, updated_at)
  values (p_id, p_display_name, now())
  on conflict (user_id)
  do update set display_name = p_display_name, updated_at = now();
end;
$$;

-- 5. Suspend / unsuspend user
drop function if exists public.admin_suspend_user;

create or replace function public.admin_suspend_user(p_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  insert into public.user_profiles (user_id, suspended_at, updated_at)
  values (p_id, now(), now())
  on conflict (user_id)
  do update set suspended_at = now(), updated_at = now();
end;
$$;

drop function if exists public.admin_unsuspend_user;

create or replace function public.admin_unsuspend_user(p_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  insert into public.user_profiles (user_id, suspended_at, updated_at)
  values (p_id, null, now())
  on conflict (user_id)
  do update set suspended_at = null, updated_at = now();
end;
$$;

-- Note: After running, the existing admin_get_users() still works (it queries auth.users directly).
-- The new admin_get_users_list() uses user_profiles for display_name and suspended status.
-- All old functions (admin_get_overview, admin_get_users, etc.) continue to work unchanged
-- since they were migrated to use is_platform_admin() by 0018.
