ALTER TABLE "workspaces" ADD COLUMN IF NOT EXISTS "suspended_by_admin" BOOLEAN NOT NULL DEFAULT false;
