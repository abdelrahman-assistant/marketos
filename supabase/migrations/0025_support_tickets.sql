-- 0025: Support tickets and messages tables
-- Run in Supabase SQL Editor

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  workspace_id uuid references public.workspaces(id),
  subject text not null,
  status text not null default 'open' check (status in ('open', 'pending', 'resolved', 'closed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  assigned_to uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id)
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  message text not null,
  created_at timestamptz not null default now(),
  attachments jsonb default '[]'::jsonb
);

create index if not exists idx_support_tickets_user_id on public.support_tickets(user_id);
create index if not exists idx_support_tickets_status on public.support_tickets(status);
create index if not exists idx_support_tickets_priority on public.support_tickets(priority);
create index if not exists idx_support_tickets_created_at on public.support_tickets(created_at desc);
create index if not exists idx_support_tickets_assigned_to on public.support_tickets(assigned_to);
create index if not exists idx_support_messages_ticket_id on public.support_messages(ticket_id);
create index if not exists idx_support_messages_created_at on public.support_messages(created_at);

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists "Platform admins full access on tickets" on public.support_tickets;
create policy "Platform admins full access on tickets" on public.support_tickets
  for all
  using ((select public.is_platform_admin()));

drop policy if exists "Users can read own tickets" on public.support_tickets;
create policy "Users can read own tickets" on public.support_tickets
  for select
  using (user_id = auth.uid());

drop policy if exists "Users can create tickets" on public.support_tickets;
create policy "Users can create tickets" on public.support_tickets
  for insert
  with check (user_id = auth.uid());

drop policy if exists "Platform admins full access on messages" on public.support_messages;
create policy "Platform admins full access on messages" on public.support_messages
  for all
  using ((select public.is_platform_admin()));

drop policy if exists "Users can read own ticket messages" on public.support_messages;
create policy "Users can read own ticket messages" on public.support_messages
  for select
  using (
    exists (
      select 1 from public.support_tickets
      where support_tickets.id = support_messages.ticket_id
        and support_tickets.user_id = auth.uid()
    )
  );

drop policy if exists "Users can create messages on own tickets" on public.support_messages;
create policy "Users can create messages on own tickets" on public.support_messages
  for insert
  with check (
    exists (
      select 1 from public.support_tickets
      where support_tickets.id = ticket_id
        and support_tickets.user_id = auth.uid()
    )
  );
