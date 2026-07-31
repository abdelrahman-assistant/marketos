-- 0031: Performance indexes for admin panel hot paths
-- Covers WHERE / JOIN / ORDER BY columns used by admin list pages and dashboards.

-- publish_logs: status+time filters (publishing dashboard, overview, history)
create index if not exists idx_publish_logs_status_attempted_at on public.publish_logs(status, attempted_at desc);
create index if not exists idx_publish_logs_content_id on public.publish_logs(content_id);

-- subscriptions: status+deleted_at filter, plan/user joins
create index if not exists idx_subscriptions_status_deleted_at on public.subscriptions(status, deleted_at);
create index if not exists idx_subscriptions_plan_id on public.subscriptions(plan_id);
create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);

-- workspace_members: member lookups by workspace+user, role filter
create index if not exists idx_workspace_members_workspace_user on public.workspace_members(workspace_id, user_id);
create index if not exists idx_workspace_members_role on public.workspace_members(role);

-- connected_accounts: platform filter (platform health)
create index if not exists idx_connected_accounts_platform on public.connected_accounts(platform);

-- workspaces: owner_id lookup (workspace detail, ownership transfer)
create index if not exists idx_workspaces_owner_id on public.workspaces(owner_id);
