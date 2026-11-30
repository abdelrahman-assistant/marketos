-- Per-user UI language (ar | en), used for emails and push notifications.
ALTER TABLE "users" ADD COLUMN "language" TEXT;
