-- 0033: Settings architecture foundation (Phase 1)
-- Run in Supabase SQL Editor
--
-- Universal configuration system per docs/admin-redesign/04-SETTINGS_ARCHITECTURE.md:
--   - system_settings: extended with category + is_encrypted (table exists from 0020)
--   - encrypted_secrets: sensitive values encrypted at rest (pgcrypto)
--   - integration_providers: provider registry with type-safe catalog
--   - integration_configs: actual configuration per provider instance
--
-- Priority chain: Database settings -> Encrypted secrets -> Environment variables -> Default -> Error

-- ============================================================
-- 1. pgcrypto (for encrypted secrets)
-- ============================================================
create extension if not exists pgcrypto;

-- ============================================================
-- 2. system_settings (created in 0020; recreate full shape if missing)
-- ============================================================
create table if not exists public.system_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default 'null'::jsonb,
  type text not null default 'string',
  category text not null default 'general',
  is_encrypted boolean not null default false,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id)
);

alter table public.system_settings add column if not exists category text default 'general';
alter table public.system_settings add column if not exists is_encrypted boolean not null default false;

alter table public.system_settings enable row level security;

drop policy if exists "Platform admins full access" on public.system_settings;
create policy "Platform admins full access" on public.system_settings
  for all
  using (
    (select public.is_platform_admin())
  );

create index if not exists idx_system_settings_key on public.system_settings (key);
create index if not exists idx_system_settings_category on public.system_settings (category);

-- ============================================================
-- 3. provider_type enum
-- ============================================================
do $$ begin
  create type provider_type as enum (
    'payments',
    'ai',
    'storage',
    'social',
    'email',
    'analytics',
    'monitoring'
  );
exception when duplicate_object then null;
end $$;

-- ============================================================
-- 4. encrypted_secrets
-- ============================================================
create table if not exists public.encrypted_secrets (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text not null,
  category text not null,
  provider text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.encrypted_secrets enable row level security;

drop policy if exists "Platform admins full access on encrypted_secrets" on public.encrypted_secrets;
create policy "Platform admins full access on encrypted_secrets" on public.encrypted_secrets
  for all
  using (
    (select public.is_platform_admin())
  );

create index if not exists idx_encrypted_secrets_key on public.encrypted_secrets (key);
create index if not exists idx_encrypted_secrets_category on public.encrypted_secrets (category);
create index if not exists idx_encrypted_secrets_provider on public.encrypted_secrets (provider);

-- ============================================================
-- 5. integration_providers (provider registry)
-- ============================================================
create table if not exists public.integration_providers (
  id uuid primary key default gen_random_uuid(),
  type provider_type not null,
  provider_name text not null,
  display_name text not null,
  description text,
  config_schema jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default false,
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  health_status text check (health_status in ('healthy', 'degraded', 'down', 'unconfigured')),
  last_health_check timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, provider_name)
);

alter table public.integration_providers enable row level security;

drop policy if exists "Platform admins full access on integration_providers" on public.integration_providers;
create policy "Platform admins full access on integration_providers" on public.integration_providers
  for all
  using (
    (select public.is_platform_admin())
  );

create index if not exists idx_integration_providers_type on public.integration_providers (type);
create index if not exists idx_integration_providers_name on public.integration_providers (provider_name);
create index if not exists idx_integration_providers_enabled on public.integration_providers (is_enabled);

-- ============================================================
-- 6. integration_configs (per-provider configuration)
-- ============================================================
create table if not exists public.integration_configs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.integration_providers(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  credentials jsonb default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.integration_configs enable row level security;

drop policy if exists "Platform admins full access on integration_configs" on public.integration_configs;
create policy "Platform admins full access on integration_configs" on public.integration_configs
  for all
  using (
    (select public.is_platform_admin())
  );

create index if not exists idx_integration_configs_provider on public.integration_configs (provider_id);
create index if not exists idx_integration_configs_workspace on public.integration_configs (workspace_id);

-- ============================================================
-- 7. Seed provider registry
-- ============================================================
insert into public.integration_providers (type, provider_name, display_name, sort_order) values
  ('payments', 'paymob', 'Paymob', 1),
  ('payments', 'stripe', 'Stripe', 2),
  ('ai', 'openai', 'OpenAI', 1),
  ('ai', 'claude', 'Claude (Anthropic)', 2),
  ('ai', 'gemini', 'Gemini (Google)', 3),
  ('ai', 'deepseek', 'DeepSeek', 4),
  ('ai', 'nara-router', 'NaraRouter', 5),
  ('ai', 'openrouter', 'OpenRouter', 6),
  ('storage', 'cloudinary', 'Cloudinary', 1),
  ('storage', 'aws-s3', 'AWS S3', 2),
  ('storage', 'cloudflare-r2', 'Cloudflare R2', 3),
  ('storage', 'supabase-storage', 'Supabase Storage', 4),
  ('social', 'meta', 'Meta (Facebook/Instagram)', 1),
  ('social', 'tiktok', 'TikTok', 2),
  ('social', 'linkedin', 'LinkedIn', 3),
  ('social', 'x', 'X (Twitter)', 4),
  ('social', 'pinterest', 'Pinterest', 5),
  ('social', 'youtube', 'YouTube', 6),
  ('email', 'resend', 'Resend', 1),
  ('email', 'smtp', 'SMTP', 2),
  ('email', 'mailgun', 'Mailgun', 3),
  ('analytics', 'ga4', 'Google Analytics 4', 1),
  ('analytics', 'meta-pixel', 'Meta Pixel', 2),
  ('monitoring', 'sentry', 'Sentry', 1),
  ('monitoring', 'posthog', 'PostHog', 2)
on conflict (type, provider_name) do nothing;
