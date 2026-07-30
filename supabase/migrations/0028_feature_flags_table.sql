create table if not exists public.feature_flags (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value boolean not null default false,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feature_flags_key on public.feature_flags (key);

alter table public.feature_flags enable row level security;

drop policy if exists "Anyone can read feature flags" on public.feature_flags;
create policy "Anyone can read feature flags" on public.feature_flags
  for select
  using (true);

drop policy if exists "Platform admins manage feature flags" on public.feature_flags;
create policy "Platform admins manage feature flags" on public.feature_flags
  for all
  using ((select public.is_platform_admin()));

insert into public.feature_flags (key, value, description) values
  ('ai_content', true, 'Enable AI-powered content generation'),
  ('team_collab', true, 'Allow workspace member invites and role management'),
  ('analytics', true, 'Show detailed analytics dashboards'),
  ('publishing', true, 'Enable direct publishing to social platforms'),
  ('monetization', true, 'Allow subscription-based monetization features'),
  ('media_library', true, 'Enable Cloudinary media upload and management'),
  ('referrals', false, 'Enable user referral and acquisition features'),
  ('dark_mode', true, 'Allow theme switching to dark mode')
on conflict (key) do nothing;
