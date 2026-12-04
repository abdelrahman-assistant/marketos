-- Per-member job title and permission list. NULL permissions = use the role defaults,
-- so every existing member keeps exactly the access they have today.
ALTER TABLE "workspace_members" ADD COLUMN IF NOT EXISTS "job_title" TEXT;
ALTER TABLE "workspace_members" ADD COLUMN IF NOT EXISTS "permissions" JSONB;
