-- Drop the removed portfolio feature tables (models removed in cbc8a74).
-- Backup taken on the server before this migration ran:
-- /home/ubuntu/portfolio-tables-backup-20261129-0712.sql (all 8 tables were empty).
DROP TABLE IF EXISTS "page_sections" CASCADE;
DROP TABLE IF EXISTS "portfolio_view_events" CASCADE;
DROP TABLE IF EXISTS "project_items" CASCADE;
DROP TABLE IF EXISTS "project_pages" CASCADE;
DROP TABLE IF EXISTS "profile_pages" CASCADE;
DROP TABLE IF EXISTS "services" CASCADE;
DROP TABLE IF EXISTS "testimonials" CASCADE;
DROP TABLE IF EXISTS "user_profiles" CASCADE;
