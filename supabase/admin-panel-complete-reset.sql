-- ============================================================================
-- Admin Panel Complete Reset — removes every trace of the Owner/Admin panel.
-- Run in Supabase SQL Editor. Dependency-safe: policies → tables → functions
-- → indexes → columns → types. Every statement is idempotent (`drop ... if
-- exists`). All admin-bypass policies on shared tables are removed; admin-only
-- tables are dropped entirely. Customer-facing objects are untouched.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. RLS POLICIES — admin bypass policies on SHARED customer tables.
--    (Policies on admin-only tables die with those tables in section 2.)
-- ----------------------------------------------------------------------------
drop policy if exists "Platform admins full access" on public.workspaces;
drop policy if exists "Platform admins can read all workspace_members" on public.workspace_members;
drop policy if exists "Platform admins can manage workspace_members" on public.workspace_members;
drop policy if exists "Platform admins full access" on public.system_settings;
drop policy if exists "Platform admins manage plan features" on public.plan_features;
drop policy if exists "Platform admins full access on events" on public.subscription_events;
drop policy if exists "Platform admins full access" on public.payments;
drop policy if exists "Platform admins full access on ai_usage_logs" on public.ai_usage_logs;
drop policy if exists "Platform admins full access on publish_logs" on public.publish_logs;
drop policy if exists "Platform admins full access on connected_accounts" on public.connected_accounts;
drop policy if exists "Platform admins view all usage" on public.usage_records;
drop policy if exists "Platform admins full access" on public.plans;
drop policy if exists "Platform admins full access" on public.subscriptions;
drop policy if exists "Platform admins full access" on public.content;

-- ----------------------------------------------------------------------------
-- 2. TABLES — admin-only. Drops cascade to their policies, indexes,
--    constraints, and dependent views automatically.
-- ----------------------------------------------------------------------------
drop table if exists public.platform_admins cascade;
drop table if exists public.admin_audit_logs cascade;
drop table if exists public.feature_flags cascade;
drop table if exists public.webhook_logs cascade;
drop table if exists public.user_profiles cascade;
drop table if exists public.support_tickets cascade;
drop table if exists public.support_messages cascade;
drop table if exists public.integration_providers cascade;
drop table if exists public.integration_configs cascade;
drop table if exists public.encrypted_secrets cascade;
drop table if exists public.usage_records cascade;

-- ----------------------------------------------------------------------------
-- 3. FUNCTIONS — admin-only RPCs and role checks. All SECURITY DEFINER helpers
--    for the admin panel. No code in the customer app references these.
--    CASCADE is used because the live database may contain admin policies or
--    views (created outside migrations) that reference these functions; any
--    such object is admin-only by definition and must go with the function.
-- ----------------------------------------------------------------------------
drop function if exists public.is_platform_admin() cascade;
drop function if exists public.is_platform_owner() cascade;
drop function if exists public.admin_get_overview() cascade;
drop function if exists public.admin_get_users() cascade;
drop function if exists public.admin_get_workspaces() cascade;
drop function if exists public.admin_get_subscriptions() cascade;
drop function if exists public.admin_get_analytics() cascade;
drop function if exists public.admin_get_workspaces_list(text, text, text, text, text, int, int) cascade;
drop function if exists public.admin_get_workspace_detail(uuid) cascade;
drop function if exists public.admin_find_user_by_email(text) cascade;
drop function if exists public.admin_get_users_list(text, text, text, int, int) cascade;
drop function if exists public.admin_get_user_detail(uuid) cascade;
drop function if exists public.admin_update_user(uuid, text) cascade;
drop function if exists public.admin_suspend_user(uuid) cascade;
drop function if exists public.admin_unsuspend_user(uuid) cascade;
drop function if exists public.admin_update_user_plan(uuid, uuid) cascade;
drop function if exists public.admin_get_ai_stats(uuid) cascade;
drop function if exists public.admin_get_ai_top_users(int, int) cascade;
drop function if exists public.admin_get_ai_top_workspaces(int, int) cascade;

-- ----------------------------------------------------------------------------
-- 4. INDEXES — performance indexes created solely for admin list pages and
--    dashboards. Customer hot paths use their own per-table indexes.
-- ----------------------------------------------------------------------------
drop index if exists public.idx_publish_logs_status_attempted_at;
drop index if exists public.idx_publish_logs_content_id;
drop index if exists public.idx_subscriptions_status_deleted_at;
drop index if exists public.idx_subscriptions_plan_id;
drop index if exists public.idx_subscriptions_user_id;
drop index if exists public.idx_workspace_members_workspace_user;
drop index if exists public.idx_workspace_members_role;
drop index if exists public.idx_connected_accounts_platform;
drop index if exists public.idx_workspaces_owner_id;

-- ----------------------------------------------------------------------------
-- 5. COLUMNS — admin-only columns on shared tables (zero references in the
--    customer app). Audit/soft-delete columns used by customer code
--    (created_by, updated_at, deleted_at, trial_*, grace_period_ends_at) stay.
-- ----------------------------------------------------------------------------
alter table public.plans drop column if exists updated_by;
alter table public.plans drop column if exists deleted_by;
alter table public.subscriptions drop column if exists updated_by;
alter table public.subscriptions drop column if exists deleted_by;
alter table public.system_settings drop column if exists category;
alter table public.system_settings drop column if exists is_encrypted;

-- ----------------------------------------------------------------------------
-- 6. TYPES — enums created for the admin settings architecture.
-- ----------------------------------------------------------------------------
drop type if exists public.provider_type cascade;

-- ----------------------------------------------------------------------------
-- 7. VERIFICATION (manual; each should return 0 rows):
--
--   select proname from pg_proc
--   where proname like 'admin_%'
--      or proname in ('is_platform_admin', 'is_platform_owner');
--
--   select tablename from pg_tables
--   where schemaname = 'public'
--     and tablename in ('platform_admins', 'admin_audit_logs', 'feature_flags',
--                       'webhook_logs', 'user_profiles', 'support_tickets',
--                       'support_messages', 'integration_providers',
--                       'integration_configs', 'encrypted_secrets',
--                       'usage_records');
--
--   select policyname, tablename from pg_policies
--   where policyname ilike '%platform admin%' or policyname ilike '%admin%';
--
--   -- Customer tables must still exist:
--   select tablename from pg_tables
--   where schemaname = 'public'
--     and tablename in ('workspaces', 'workspace_members', 'subscriptions',
--                       'plans', 'plan_features', 'payments', 'content',
--                       'publish_logs', 'connected_accounts', 'ai_usage_logs',
--                       'leads', 'system_settings', 'subscription_events');
-- ============================================================================
