CREATE TABLE IF NOT EXISTS "ideas" (
    "id" TEXT NOT NULL,
    "workspace_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'unassigned',
    "platform" TEXT,
    "assignee_id" TEXT,
    "due_date" TIMESTAMP(3),
    "content_id" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "ideas_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ideas_workspace_id_deleted_at_idx" ON "ideas"("workspace_id", "deleted_at");
DO $$ BEGIN
  ALTER TABLE "ideas" ADD CONSTRAINT "ideas_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
