-- Admin Dashboard Functions
-- Run in Supabase SQL Editor
-- These use SECURITY DEFINER so the platform owner (owner@marketos.com)
-- can query cross-workspace data without a service_role key.

-- Helper: check if caller is platform owner
create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
as $$
  select current_setting('request.jwt.claims', true)::json->>'email' = 'owner@marketos.com'
  or auth.email() = 'owner@marketos.com';
$$;

-- Overview stats
create or replace function public.admin_get_overview()
returns table (
  total_users bigint,
  active_workspaces bigint,
  active_subscriptions bigint,
  monthly_revenue numeric,
  total_content_published bigint
)
language plpgsql
security definer
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Unauthorized';
  end if;

  return query
  select
    (select count(*) from auth.users)::bigint,
    (select count(*) from public.workspaces where deleted_at is null)::bigint,
    (select count(*) from public.subscriptions where status = 'active')::bigint,
    (select coalesce(sum(amount_egp), 0) from public.subscriptions where status = 'active')::numeric,
    (select count(*) from public.content where status = 'published')::bigint;
end;
$$;

-- Users list
create or replace function public.admin_get_users()
returns table (
  id uuid,
  email text,
  display_name text,
  workspace_count bigint,
  plan text,
  created_at timestamptz
)
language plpgsql
security definer
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Unauthorized';
  end if;

  return query
  select
    u.id,
    u.email::text,
    (u.raw_user_meta_data ->> 'display_name')::text,
    coalesce((select count(*) from public.workspaces w where w.owner_id = u.id and w.deleted_at is null), 0)::bigint,
    coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = u.id and s.status = 'active' limit 1), 'Free'),
    u.created_at
  from auth.users u
  order by u.created_at desc;
end;
$$;

-- Workspaces list
create or replace function public.admin_get_workspaces()
returns table (
  id uuid,
  name text,
  owner_email text,
  member_count bigint,
  plan text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Unauthorized';
  end if;

  return query
  select
    w.id,
    w.name,
    (select u.email::text from auth.users u where u.id = w.owner_id),
    (select count(*) from public.workspace_members wm where wm.workspace_id = w.id)::bigint + 1,
    coalesce((select p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.user_id = w.owner_id and s.status = 'active' limit 1), 'Free'),
    case when w.deleted_at is null then 'Active' else 'Archived' end,
    w.created_at
  from public.workspaces w
  order by w.created_at desc;
end;
$$;

-- Subscriptions list
create or replace function public.admin_get_subscriptions()
returns table (
  user_id uuid,
  user_email text,
  plan text,
  status text,
  amount_egp numeric,
  started_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Unauthorized';
  end if;

  return query
  select
    s.user_id,
    (select u.email::text from auth.users u where u.id = s.user_id),
    p.name,
    s.status,
    coalesce(s.amount_egp, p.price_egp, 0),
    s.started_at,
    s.expires_at
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  order by s.started_at desc;
end;
$$;

-- Platform analytics (publishing stats)
create or replace function public.admin_get_analytics()
returns table (
  total_published bigint,
  total_failed bigint,
  active_platforms text[]
)
language plpgsql
security definer
as $$
begin
  if not public.is_platform_owner() then
    raise exception 'Unauthorized';
  end if;

  return query
  select
    coalesce(count(*) filter (where pl.status = 'published'), 0)::bigint,
    coalesce(count(*) filter (where pl.status = 'failed'), 0)::bigint,
    coalesce(array_agg(distinct c.platform) filter (where c.platform is not null), '{}'::text[])
  from public.publish_logs pl
  left join public.content c on c.id = pl.content_id;
end;
$$;
