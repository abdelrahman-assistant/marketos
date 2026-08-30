-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "education" JSONB,
ADD COLUMN     "experience" JSONB,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "professional_title" TEXT;
