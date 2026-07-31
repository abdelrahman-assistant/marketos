-- 0032: SQL aggregation functions for AI usage admin pages
-- Replaces client-side load-everything aggregation in admin-ai-usage.ts.

-- AI usage stats (totals, today, month, active users/workspaces, top model)
create or replace function public.admin_get_ai_stats(p_workspace_id uuid default null)
returns table (
  total_generations bigint,
  today_generations bigint,
  month_generations bigint,
  active_ai_users bigint,
  active_ai_workspaces bigint,
  total_workspaces bigint,
  most_used_model text,
  most_used_model_count bigint
)
language sql
stable
security definer
as $$
  with filtered as (
    select user_id, workspace_id, model, generations, created_at
    from public.ai_usage_logs
    where (p_workspace_id is null or workspace_id = p_workspace_id)
  ),
  model_ranks as (
    select model, count(*) as cnt,
           row_number() over (order by count(*) desc) as rn
    from filtered
    where model is not null
    group by model
  )
  select
    coalesce((select sum(generations) from filtered), 0)::bigint,
    coalesce((select sum(generations) from filtered where created_at >= date_trunc('day', now())), 0)::bigint,
    coalesce((select sum(generations) from filtered where created_at >= date_trunc('month', now())), 0)::bigint,
    (select count(distinct user_id) from filtered)::bigint,
    (select count(distinct workspace_id) from filtered)::bigint,
    (select count(*) from public.workspaces where deleted_at is null)::bigint,
    (select model from model_ranks where rn = 1),
    coalesce((select cnt from model_ranks where rn = 1), 0)::bigint;
$$;

-- Top AI users by total generations
create or replace function public.admin_get_ai_top_users(p_limit integer default 10, p_days integer default null)
returns table (
  user_id uuid,
  total_generations bigint
)
language sql
stable
security definer
as $$
  select user_id, sum(generations)::bigint as total_generations
  from public.ai_usage_logs
  where (p_days is null or created_at >= now() - make_interval(days => p_days))
  group by user_id
  order by total_generations desc
  limit p_limit;
$$;

-- Top AI workspaces by total generations
create or replace function public.admin_get_ai_top_workspaces(p_limit integer default 10, p_days integer default null)
returns table (
  workspace_id uuid,
  workspace_name text,
  total_generations bigint
)
language sql
stable
security definer
as $$
  select l.workspace_id, coalesce(w.name, 'Unknown')::text, sum(l.generations)::bigint as total_generations
  from public.ai_usage_logs l
  left join public.workspaces w on w.id = l.workspace_id
  where (p_days is null or l.created_at >= now() - make_interval(days => p_days))
  group by l.workspace_id, w.name
  order by total_generations desc
  limit p_limit;
$$;
