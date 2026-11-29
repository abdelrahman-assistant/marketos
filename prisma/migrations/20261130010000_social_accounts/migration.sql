ALTER TABLE "publish_jobs" ADD COLUMN "account_id" TEXT;
CREATE TABLE "social_accounts" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "network" TEXT NOT NULL,
  "handle" TEXT NOT NULL,
  "external_id" TEXT,
  "secret_enc" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "social_accounts_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "social_accounts_user_id_workspace_id_network_handle_key" ON "social_accounts"("user_id","workspace_id","network","handle");
CREATE INDEX "social_accounts_workspace_id_user_id_idx" ON "social_accounts"("workspace_id","user_id");
