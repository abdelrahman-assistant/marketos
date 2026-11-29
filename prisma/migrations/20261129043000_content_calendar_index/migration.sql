-- Composite index for the calendar/planning hot path:
-- workspace-scoped, soft-delete-filtered, date-range queries on content.
CREATE INDEX "content_workspace_id_deleted_at_planned_at_idx" ON "content"("workspace_id", "deleted_at", "planned_at");
