ALTER TABLE "content_shares"
  ADD COLUMN "approval_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "auto_approve_hours" INTEGER,
  ADD COLUMN "client_email" TEXT,
  ADD COLUMN "approval_requested_at" TIMESTAMP(3),
  ADD COLUMN "reminder_count" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "last_reminder_at" TIMESTAMP(3);

CREATE TABLE "content_approvals" (
  "id" TEXT NOT NULL,
  "content_id" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 0,
  "decision" TEXT NOT NULL,
  "comment" TEXT,
  "client_name" TEXT,
  "source" TEXT NOT NULL DEFAULT 'client',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "content_approvals_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "content_approvals_content_id_idx" ON "content_approvals"("content_id");
ALTER TABLE "content_approvals" ADD CONSTRAINT "content_approvals_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "content"("id") ON DELETE CASCADE ON UPDATE CASCADE;
