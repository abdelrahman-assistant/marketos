-- 0023: Admin can change a user's plan
-- Run in Supabase SQL Editor

-- Add missing audit column to subscriptions
alter table public.subscriptions add column if not exists updated_at timestamptz;

-- Admin RPC: update a user's plan by changing their active subscription
drop function if exists public.admin_update_user_plan;

create or replace function public.admin_update_user_plan(
  p_user_id uuid,
  p_plan_id uuid
)
returns void
language plpgsql
security definer
as $$
declare
  v_existing_sub_id uuid;
  v_current_plan_id uuid;
  v_admin_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Unauthorized';
  end if;

  select id, plan_id into v_existing_sub_id, v_current_plan_id
  from public.subscriptions
  where user_id = p_user_id
    and status = 'active'
    and deleted_at is null
  order by started_at desc
  limit 1;

  select auth.uid() into v_admin_id;

  if v_existing_sub_id is not null then
    update public.subscriptions
    set plan_id = p_plan_id,
        updated_at = now(),
        updated_by = v_admin_id
    where id = v_existing_sub_id;

    insert into public.subscription_events (
      subscription_id, event_type,
      from_plan_id, to_plan_id,
      from_status, to_status,
      created_by, metadata
    ) values (
      v_existing_sub_id, 'admin_changed_plan',
      v_current_plan_id, p_plan_id,
      'active', 'active',
      v_admin_id,
      jsonb_build_object('reason', 'admin_change')
    );
  else
    insert into public.subscriptions (
      user_id, plan_id, status,
      started_at, created_by, updated_by, updated_at
    ) values (
      p_user_id, p_plan_id, 'active',
      now(), v_admin_id, v_admin_id, now()
    )
    returning id into v_existing_sub_id;

    insert into public.subscription_events (
      subscription_id, event_type,
      to_plan_id, to_status,
      created_by, metadata
    ) values (
      v_existing_sub_id, 'admin_created_subscription',
      p_plan_id, 'active',
      v_admin_id,
      jsonb_build_object('reason', 'admin_change')
    );
  end if;
end;
$$;
