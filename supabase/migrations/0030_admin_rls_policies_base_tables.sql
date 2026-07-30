-- 0030: Admin bypass RLS policies for base tables (plans, subscriptions, content)
-- These tables were created before migration tracking started and lack admin bypass policies.

-- Enable RLS (safe to run if already enabled)
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.content enable row level security;

-- Plans
drop policy if exists "Platform admins full access on plans" on public.plans;
create policy "Platform admins full access on plans" on public.plans
  for all using ((select public.is_platform_admin()));

-- Subscriptions
drop policy if exists "Platform admins full access on subscriptions" on public.subscriptions;
create policy "Platform admins full access on subscriptions" on public.subscriptions
  for all using ((select public.is_platform_admin()));

-- Content
drop policy if exists "Platform admins full access on content" on public.content;
create policy "Platform admins full access on content" on public.content
  for all using ((select public.is_platform_admin()));
