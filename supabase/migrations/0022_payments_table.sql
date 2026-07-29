-- 0022: Payments table + Paymob config in system_settings
-- Run in Supabase SQL Editor
--
-- Creates:
--   - payments table (transaction records)
--   - system_settings entries for Paymob config
--   - RLS + indexes on payments

-- ============================================================
-- 1. payments table
-- ============================================================
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  provider text not null default 'paymob',
  order_id text,
  amount_egp integer not null,
  currency text not null default 'EGP',
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded')),
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.payments enable row level security;

drop policy if exists "Platform admins full access" on public.payments;
create policy "Platform admins full access" on public.payments
  for all
  using (
    (select public.is_platform_admin())
  );

drop policy if exists "Users can view own payments" on public.payments;
create policy "Users can view own payments" on public.payments
  for select
  using (
    user_id = auth.uid()
  );

create index if not exists idx_payments_user on public.payments(user_id);
create index if not exists idx_payments_subscription on public.payments(subscription_id);
create index if not exists idx_payments_order on public.payments(order_id);
create index if not exists idx_payments_status on public.payments(status);

-- ============================================================
-- 2. System settings for Paymob (seeded, can be overridden in UI)
-- ============================================================
insert into public.system_settings (key, value, type, description) values
  ('paymob.api_key', '""', 'string', 'Paymob API key (overrides PAYMOB_API_KEY env var)'),
  ('paymob.hmac_secret', '""', 'string', 'Paymob HMAC secret (overrides PAYMOB_HMAC_SECRET env var)'),
  ('paymob.integration_id', '""', 'string', 'Paymob integration ID (overrides PAYMOB_INTEGRATION_ID env var)'),
  ('paymob.iframe_id', '""', 'string', 'Paymob iframe ID (overrides PAYMOB_IFRAME_ID env var)')
on conflict (key) do nothing;
