create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  workspace_id uuid not null references public.workspaces(id),
  generations integer not null default 1,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_logs_user_id on public.ai_usage_logs(user_id);
create index if not exists idx_ai_usage_logs_workspace_id on public.ai_usage_logs(workspace_id);
create index if not exists idx_ai_usage_logs_created_at on public.ai_usage_logs(created_at desc);
create index if not exists idx_ai_usage_logs_model on public.ai_usage_logs(model);

alter table public.ai_usage_logs enable row level security;

drop policy if exists "Platform admins full access on ai_usage_logs" on public.ai_usage_logs;
create policy "Platform admins full access on ai_usage_logs" on public.ai_usage_logs
  for all
  using ((select public.is_platform_admin()));

drop policy if exists "Users can read own usage logs" on public.ai_usage_logs;
create policy "Users can read own usage logs" on public.ai_usage_logs
  for select
  using (user_id = auth.uid());

drop policy if exists "Users can insert own usage logs" on public.ai_usage_logs;
create policy "Users can insert own usage logs" on public.ai_usage_logs
  for insert
  with check (user_id = auth.uid());
