-- AlterTable
ALTER TABLE "media_files" ADD COLUMN "share_token" TEXT NOT NULL DEFAULT '';

-- Backfill existing rows with unique values (media_files is currently empty)
UPDATE "media_files"
SET "share_token" = 'mf_' || gen_random_uuid()::text
WHERE "share_token" = '';

-- CreateIndex
CREATE UNIQUE INDEX "media_files_share_token_key" ON "media_files"("share_token");