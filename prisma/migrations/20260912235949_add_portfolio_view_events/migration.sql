-- CreateTable
CREATE TABLE "portfolio_view_events" (
    "id" TEXT NOT NULL,
    "profile_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "project_page_id" TEXT,
    "country" TEXT,
    "language" TEXT,
    "referrer" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portfolio_view_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "portfolio_view_events_profile_id_created_at_idx" ON "portfolio_view_events"("profile_id", "created_at");

-- CreateIndex
CREATE INDEX "portfolio_view_events_profile_id_event_type_created_at_idx" ON "portfolio_view_events"("profile_id", "event_type", "created_at");

-- AddForeignKey
ALTER TABLE "portfolio_view_events" ADD CONSTRAINT "portfolio_view_events_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
