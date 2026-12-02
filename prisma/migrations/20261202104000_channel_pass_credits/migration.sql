CREATE TABLE IF NOT EXISTS "channel_pass_credits" (
    "id" TEXT NOT NULL,
    "workspace_id" TEXT NOT NULL,
    "network" TEXT NOT NULL,
    "paid_until" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "channel_pass_credits_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "channel_pass_credits_workspace_id_network_key" ON "channel_pass_credits"("workspace_id", "network");
UPDATE "plans" SET "trial_days" = 0;
