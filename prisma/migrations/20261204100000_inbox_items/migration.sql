CREATE TABLE "inbox_items" (
    "id" TEXT NOT NULL,
    "workspace_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'comment',
    "platform" TEXT NOT NULL,
    "job_id" TEXT,
    "platform_post_id" TEXT,
    "post_title" TEXT,
    "external_id" TEXT NOT NULL,
    "author_name" TEXT,
    "text" TEXT NOT NULL,
    "posted_at" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'open',
    "assigned_to" TEXT,
    "reply_text" TEXT,
    "replied_at" TIMESTAMP(3),
    "replied_by" TEXT,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "inbox_items_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "inbox_items_workspace_id_platform_external_id_key" ON "inbox_items"("workspace_id", "platform", "external_id");
CREATE INDEX "inbox_items_workspace_id_status_posted_at_idx" ON "inbox_items"("workspace_id", "status", "posted_at");
CREATE INDEX "inbox_items_workspace_id_assigned_to_idx" ON "inbox_items"("workspace_id", "assigned_to");
