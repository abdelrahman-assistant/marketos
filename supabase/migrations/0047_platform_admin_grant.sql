-- 0047: Grant platform admin to abdulrhmanhassanisc@gmail.com
-- Run in Supabase SQL Editor.
--
-- The new admin panel detects admins via `isAdminUser()` in
-- src/lib/actions/admin.ts, which checks two sources (both service-role):
--   1. public.profiles.is_admin = true
--   2. auth.users.raw_user_meta_data.is_admin = true
--
-- This migration grants BOTH flags to the target user so admin detection
-- works regardless of which source is present in the live database.
-- It is fully idempotent and touches ONLY the target email — no other
-- user's data is modified.

-- ============================================================
-- 1. Ensure profiles table exists (referenced by app code for
--    member lists and admin user info; not created by any prior
--    migration, so it may or may not exist in the live DB).
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Ensure required columns exist (in case the table pre-existed)
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- ============================================================
-- 2. RLS: member lists are read with the user session client,
--    so authenticated users need SELECT access.
-- ============================================================
alter table public.profiles enable row level security;

grant select on public.profiles to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Profiles readable by authenticated users'
  ) then
    create policy "Profiles readable by authenticated users"
      on public.profiles
      for select
      to authenticated
      using (true);
  end if;
end $$;

-- ============================================================
-- 3. Grant the admin flag — profiles detection path.
--    Creates the profile row if it does not exist yet.
-- ============================================================
insert into public.profiles (id, is_admin)
select u.id, true
from auth.users u
where u.email = 'abdulrhmanhassanisc@gmail.com'
on conflict (id) do update set is_admin = true;

-- ============================================================
-- 4. Grant the admin flag — auth metadata detection path.
--    Idempotent: only sets the flag, never removes it.
-- ============================================================
update auth.users
set raw_user_meta_data =
  coalesce(raw_user_meta_data, '{}'::jsonb) || '{"is_admin": true}'::jsonb
where email = 'abdulrhmanhassanisc@gmail.com';
