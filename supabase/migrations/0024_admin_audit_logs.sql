-- 0024: Admin audit logs table
-- Run in Supabase SQL Editor

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id),
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at on public.admin_audit_logs(created_at desc);
create index if not exists idx_admin_audit_logs_admin_id on public.admin_audit_logs(admin_id);
create index if not exists idx_admin_audit_logs_target on public.admin_audit_logs(target_type, target_id);
create index if not exists idx_admin_audit_logs_action on public.admin_audit_logs(action);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Platform admins can read audit logs" on public.admin_audit_logs;
create policy "Platform admins can read audit logs" on public.admin_audit_logs
  for select
  using ((select public.is_platform_admin()));

drop policy if exists "Platform admins can insert audit logs" on public.admin_audit_logs;
create policy "Platform admins can insert audit logs" on public.admin_audit_logs
  for insert
  with check ((select public.is_platform_admin()));
