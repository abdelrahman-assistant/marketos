-- 0020: Subscription Foundation
-- Run in Supabase SQL Editor
--
-- Core subscription infrastructure:
--   - system_settings table (platform-wide config)
--   - plan_features table (normalized feature flags per plan)
--   - subscription_events table (audit trail)
--   - workspace_id on subscriptions (Workspace is the billing unit)
--   - Audit columns on plans and subscriptions
--   - Trial period support
--   - RLS policies for all new tables

-- ============================================================
-- 1. system_settings
-- ============================================================
create table if not exists public.system_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default 'null'::jsonb,
  type text not null default 'string',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id)
);

alter table public.system_settings enable row level security;

drop policy if exists "Platform admins full access" on public.system_settings;
create policy "Platform admins full access" on public.system_settings
  for all
  using (
    (select public.is_platform_admin())
  );

create index if not exists idx_system_settings_key on public.system_settings (key);

-- ============================================================
-- 2. plan_features (normalized feature flags per plan)
-- ============================================================
create table if not exists public.plan_features (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete cascade,
  feature_key text not null,
  feature_value jsonb not null default 'true'::jsonb,
  created_at timestamptz not null default now(),
  unique (plan_id, feature_key)
);

alter table public.plan_features enable row level security;

drop policy if exists "Anyone can read plan features" on public.plan_features;
create policy "Anyone can read plan features" on public.plan_features
  for select
  using (
    exists (
      select 1 from public.plans p
      where p.id = plan_id and p.is_active = true
    )
  );

drop policy if exists "Platform admins manage plan features" on public.plan_features;
create policy "Platform admins manage plan features" on public.plan_features
  for all
  using (
    (select public.is_platform_admin())
  );

create index if not exists idx_plan_features_plan_id on public.plan_features (plan_id);

-- ============================================================
-- 3. subscription_events (audit trail)
-- ============================================================
create table if not exists public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  event_type text not null,
  from_status text,
  to_status text,
  from_plan_id uuid references public.plans(id),
  to_plan_id uuid references public.plans(id),
  metadata jsonb default '{}'::jsonb,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.subscription_events enable row level security;

create index if not exists idx_subscription_events_subscription_id on public.subscription_events (subscription_id);
create index if not exists idx_subscription_events_created_at on public.subscription_events (created_at);

-- ============================================================
-- 4. Alter plans: add audit columns + trial_days
-- ============================================================
alter table public.plans add column if not exists updated_at timestamptz not null default now();
alter table public.plans add column if not exists created_by uuid references auth.users(id);
alter table public.plans add column if not exists updated_by uuid references auth.users(id);
alter table public.plans add column if not exists deleted_at timestamptz;
alter table public.plans add column if not exists deleted_by uuid references auth.users(id);
alter table public.plans add column if not exists trial_days int not null default 0 check (trial_days >= 0);
alter table public.plans add column if not exists sort_order int not null default 0;

-- ============================================================
-- 5. Alter subscriptions: add workspace_id + audit columns + trial
-- ============================================================
alter table public.subscriptions add column if not exists workspace_id uuid references public.workspaces(id);
alter table public.subscriptions add column if not exists created_by uuid references auth.users(id);
alter table public.subscriptions add column if not exists updated_by uuid references auth.users(id);
alter table public.subscriptions add column if not exists deleted_at timestamptz;
alter table public.subscriptions add column if not exists deleted_by uuid references auth.users(id);
alter table public.subscriptions add column if not exists trial_started_at timestamptz;
alter table public.subscriptions add column if not exists trial_ends_at timestamptz;
alter table public.subscriptions add column if not exists grace_period_ends_at timestamptz;

-- Index for workspace lookups
create index if not exists idx_subscriptions_workspace_id on public.subscriptions (workspace_id);

-- subscription_events RLS (depends on workspace_id existing)
drop policy if exists "Workspace members view own events" on public.subscription_events;
create policy "Workspace members view own events" on public.subscription_events
  for select
  using (
    exists (
      select 1 from public.subscriptions s
      join public.workspace_members wm on wm.workspace_id = s.workspace_id
      where s.id = subscription_id and wm.user_id = auth.uid()
    )
  );

drop policy if exists "Platform admins full access on events" on public.subscription_events;
create policy "Platform admins full access on events" on public.subscription_events
  for all
  using (
    (select public.is_platform_admin())
  );

-- ============================================================
-- 6. Seed default system settings
-- ============================================================
insert into public.system_settings (key, value, type, description) values
  ('billing.trial_days', '7', 'integer', 'Default trial period duration in days'),
  ('billing.grace_period_days', '3', 'integer', 'Grace period after expiration before suspension'),
  ('billing.currency', '"EGP"', 'string', 'Display currency code'),
  ('billing.currency_symbol', '"EGP"', 'string', 'Display currency symbol'),
  ('subscription.default_status', '"active"', 'string', 'Default status for new subscriptions'),
  ('subscription.auto_create_free', 'true', 'boolean', 'Auto-create Free subscription for new workspaces')
on conflict (key) do nothing;

-- ============================================================
-- 7. Seed plan_features for existing plans
-- ============================================================
insert into public.plan_features (plan_id, feature_key, feature_value)
select id, 'publishing', to_jsonb(has_publishing)
from public.plans
on conflict (plan_id, feature_key) do nothing;

insert into public.plan_features (plan_id, feature_key, feature_value)
select id, 'ai_generations_per_day', to_jsonb(ai_generations_per_day)
from public.plans
on conflict (plan_id, feature_key) do nothing;

insert into public.plan_features (plan_id, feature_key, feature_value)
select id, 'workspace_limit', to_jsonb(workspace_limit)
from public.plans
on conflict (plan_id, feature_key) do nothing;

insert into public.plan_features (plan_id, feature_key, feature_value)
select id, 'posts_per_month', to_jsonb(posts_per_month)
from public.plans
on conflict (plan_id, feature_key) do nothing;

insert into public.plan_features (plan_id, feature_key, feature_value)
select id, 'storage_mb', to_jsonb(storage_mb)
from public.plans
on conflict (plan_id, feature_key) do nothing;

-- ============================================================
-- 8. Seed: backfill subscription events for existing subscriptions
-- ============================================================
insert into public.subscription_events (subscription_id, event_type, to_status, created_by, created_at)
select s.id, 'created', s.status, s.user_id, s.started_at
from public.subscriptions s
where s.deleted_at is null
  and not exists (
    select 1 from public.subscription_events se
    where se.subscription_id = s.id and se.event_type = 'created'
  );

-- ============================================================
-- 9. Set sort_order for existing plans
-- ============================================================
update public.plans set sort_order = 0 where name = 'free';
update public.plans set sort_order = 1 where name = 'starter';
update public.plans set sort_order = 2 where name = 'pro';
