-- Remove AI, social publishing, and platform analytics storage
-- Drops AiUsageLog, PublishLog, ConnectedAccount tables and the
-- Plan.aiGenerationsPerDay / Plan.hasPublishing columns.

-- Drop dependent tables first (publish_logs references connected_accounts)
DROP TABLE IF EXISTS "publish_logs";
DROP TABLE IF EXISTS "connected_accounts";
DROP TABLE IF EXISTS "ai_usage_logs";

-- Drop removed plan columns (warnings acknowledged: seeded values discarded)
ALTER TABLE "plans" DROP COLUMN IF EXISTS "ai_generations_per_day";
ALTER TABLE "plans" DROP COLUMN IF EXISTS "has_publishing";
