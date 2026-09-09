-- AlterTable
ALTER TABLE "project_pages" ADD COLUMN     "back_button_label" TEXT NOT NULL DEFAULT 'Back to Portfolio',
ADD COLUMN     "display_mode" TEXT NOT NULL DEFAULT 'grid',
ADD COLUMN     "linked_from_project_id" TEXT,
ADD COLUMN     "show_back_button" BOOLEAN NOT NULL DEFAULT true;
