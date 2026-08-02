-- 0046_simplify_pricing.sql
-- MarketOS: simplify pricing to exactly 2 plans (Free + Pro).
-- Deactivates all other plans so pricing UI only shows Free and Pro.
-- Existing subscriptions are left untouched (no data deletion, no downgrades).

-- 1) Deactivate every plan that is not free or pro
update public.plans
set is_active = false,
    sort_order = 99
where name not in ('free', 'pro')
  and is_active = true;

-- 2) Free plan: 0 EGP, 1 workspace, 30 posts/month, manual publishing
--    (has_publishing = true => accounts can be connected and posts published manually)
insert into public.plans (name, price_egp, workspace_limit, posts_per_month, has_publishing, is_active, trial_days, sort_order)
select 'free', 0, 1, 30, true, true, 0, 1
where not exists (select 1 from public.plans where name = 'free');

update public.plans
set price_egp = 0,
    workspace_limit = 1,
    posts_per_month = 30,
    has_publishing = true,
    is_active = true,
    sort_order = 1
where name = 'free';

-- 3) Pro plan: 300 EGP/month, 5 workspaces, unlimited posts (-1), scheduled publishing
insert into public.plans (name, price_egp, workspace_limit, posts_per_month, has_publishing, is_active, trial_days, sort_order)
select 'pro', 300, 5, -1, true, true, 0, 2
where not exists (select 1 from public.plans where name = 'pro');

update public.plans
set price_egp = 300,
    workspace_limit = 5,
    posts_per_month = -1,
    has_publishing = true,
    is_active = true,
    sort_order = 2
where name = 'pro';

-- 4) Remove storage/AI feature rows so pricing never references them
delete from public.plan_features
where feature_key ilike '%storage%'
   or feature_key ilike '%ai%'
   or feature_key ilike '%generation%';
