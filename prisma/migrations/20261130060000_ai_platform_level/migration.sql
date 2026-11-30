-- AI providers become platform-level: workspace_id NULL means the platform provider.
ALTER TABLE "ai_providers" ALTER COLUMN "workspace_id" DROP NOT NULL;
