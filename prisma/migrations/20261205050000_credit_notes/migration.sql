CREATE TABLE "credit_notes" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "subscription_id" TEXT,
  "amount_egp" INTEGER NOT NULL,
  "used_egp" INTEGER NOT NULL DEFAULT 0,
  "source" TEXT NOT NULL DEFAULT 'proration',
  "reason" TEXT,
  "metadata" JSONB NOT NULL,
  "created_by" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "credit_notes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "credit_notes_user_id_idx" ON "credit_notes"("user_id");
CREATE INDEX "credit_notes_subscription_id_idx" ON "credit_notes"("subscription_id");
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
