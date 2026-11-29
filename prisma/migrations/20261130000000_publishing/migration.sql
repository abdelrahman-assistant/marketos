CREATE TABLE "publishing_connections" (
  "id" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "settings" JSONB NOT NULL DEFAULT '{}',
  "secret_enc" TEXT,
  "last_checked_at" TIMESTAMP(3),
  "last_status" TEXT,
  "last_error" TEXT,
  "updated_by" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "publishing_connections_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "publishing_connections_workspace_id_provider_key" ON "publishing_connections"("workspace_id","provider");
ALTER TABLE "publishing_connections" ADD CONSTRAINT "publishing_connections_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "publish_jobs" (
  "id" TEXT NOT NULL,
  "workspace_id" TEXT NOT NULL,
  "content_id" TEXT,
  "provider" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "media_urls" TEXT[],
  "scheduled_for" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'queued',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "external_id" TEXT,
  "external_url" TEXT,
  "error" TEXT,
  "created_by" TEXT,
  "published_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "publish_jobs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "publish_jobs_workspace_id_created_at_idx" ON "publish_jobs"("workspace_id","created_at");
CREATE INDEX "publish_jobs_status_scheduled_for_idx" ON "publish_jobs"("status","scheduled_for");
ALTER TABLE "publish_jobs" ADD CONSTRAINT "publish_jobs_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
