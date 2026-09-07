/*
  Warnings:

  - You are about to drop the `portfolio_items` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "portfolio_items" DROP CONSTRAINT "portfolio_items_content_id_fkey";

-- DropForeignKey
ALTER TABLE "portfolio_items" DROP CONSTRAINT "portfolio_items_profile_id_fkey";

-- AlterTable
ALTER TABLE "media_files" ALTER COLUMN "share_token" DROP DEFAULT;

-- DropTable
DROP TABLE "portfolio_items";

-- CreateTable
CREATE TABLE "profile_pages" (
    "id" TEXT NOT NULL,
    "profile_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "page_order" INTEGER NOT NULL DEFAULT 0,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profile_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "page_sections" (
    "id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "section_type" TEXT NOT NULL,
    "section_order" INTEGER NOT NULL DEFAULT 0,
    "content" JSONB NOT NULL,
    "settings" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_pages" (
    "id" TEXT NOT NULL,
    "profile_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "cover_image" TEXT,
    "project_url" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "gallery" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "content" JSONB,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_pages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_pages_profile_id_idx" ON "profile_pages"("profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "profile_pages_profile_id_slug_key" ON "profile_pages"("profile_id", "slug");

-- CreateIndex
CREATE INDEX "page_sections_page_id_idx" ON "page_sections"("page_id");

-- CreateIndex
CREATE INDEX "project_pages_profile_id_idx" ON "project_pages"("profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_pages_profile_id_slug_key" ON "project_pages"("profile_id", "slug");

-- AddForeignKey
ALTER TABLE "profile_pages" ADD CONSTRAINT "profile_pages_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "page_sections" ADD CONSTRAINT "page_sections_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "profile_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_pages" ADD CONSTRAINT "project_pages_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
