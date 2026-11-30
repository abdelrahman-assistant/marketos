-- Social accounts belong to the workspace, not to the person who connected them.
-- Reads, writes and the publishing worker are all scoped by workspace_id; user_id
-- now only records who connected the account. No row is changed or deleted.
DROP INDEX IF EXISTS "social_accounts_user_id_workspace_id_network_handle_key";
CREATE UNIQUE INDEX "social_accounts_workspace_id_network_handle_key"
  ON "social_accounts"("workspace_id", "network", "handle");
