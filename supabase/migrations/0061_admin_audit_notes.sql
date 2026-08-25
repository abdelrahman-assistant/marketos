-- 0061: Admin audit log + internal user notes
-- Run via `supabase db push` (or paste in SQL Editor).
--
-- Supports:
--   * Manual plan changes with a recorded reason (section 2)
--   * Internal admin notes on a user (section 2)
--   * General admin audit log / activity feed (section 2 + section 7)

-- ============================================================
-- 1. admin_audit_log
-- ============================================================
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id),
  action text not null,
  target_type text not null,
  target_id uuid,
  target_user_id uuid references auth.users(id),
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_log_created_at on public.admin_audit_log (created_at desc);
create index if not exists idx_admin_audit_log_target_user on public.admin_audit_log (target_user_id);
create index if not exists idx_admin_audit_log_action on public.admin_audit_log (action);

alter table public.admin_audit_log enable row level security;

drop policy if exists "Admins manage audit log" on public.admin_audit_log;
create policy "Admins manage audit log" on public.admin_audit_log
  for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  )
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

-- ============================================================
-- 2. admin_user_notes
-- ============================================================
create table if not exists public.admin_user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  admin_id uuid references auth.users(id),
  note text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_user_notes_user on public.admin_user_notes (user_id, created_at desc);

alter table public.admin_user_notes enable row level security;

drop policy if exists "Admins manage user notes" on public.admin_user_notes;
create policy "Admins manage user notes" on public.admin_user_notes
  for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  )
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );
