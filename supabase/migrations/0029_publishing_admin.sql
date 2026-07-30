-- 0029: Publishing administration — add canceled status, platform admin policies, webhook_logs table

-- Add platform admin bypass to publish_logs
drop policy if exists "Platform admins full access on publish_logs" on public.publish_logs;
create policy "Platform admins full access on publish_logs" on public.publish_logs
  for all
  using ((select public.is_platform_admin()));

-- Add platform admin bypass to connected_accounts
drop policy if exists "Platform admins full access on connected_accounts" on public.connected_accounts;
create policy "Platform admins full access on connected_accounts" on public.connected_accounts
  for all
  using ((select public.is_platform_admin()));

-- Add 'canceled' to publish_logs status constraint
alter table public.publish_logs
  drop constraint if exists publish_logs_status_check;

alter table public.publish_logs
  add constraint publish_logs_status_check
  check (status in ('queued', 'publishing', 'published', 'failed', 'canceled'));

-- Create webhook_logs table
create table if not exists public.webhook_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  direction text not null check (direction in ('incoming', 'outgoing')),
  payload jsonb not null,
  response jsonb,
  status text,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_webhook_logs_event_type on public.webhook_logs(event_type);
create index if not exists idx_webhook_logs_direction on public.webhook_logs(direction);
create index if not exists idx_webhook_logs_status on public.webhook_logs(status);
create index if not exists idx_webhook_logs_created_at on public.webhook_logs(created_at desc);

alter table public.webhook_logs enable row level security;

drop policy if exists "Platform admins full access on webhook_logs" on public.webhook_logs;
create policy "Platform admins full access on webhook_logs" on public.webhook_logs
  for all
  using ((select public.is_platform_admin()));

drop policy if exists "Anyone can insert webhook_logs" on public.webhook_logs;
create policy "Anyone can insert webhook_logs" on public.webhook_logs
  for insert
  with check (true);
