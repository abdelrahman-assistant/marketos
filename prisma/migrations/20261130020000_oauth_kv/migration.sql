CREATE TABLE "oauth_kv" (
  "kind" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3),
  CONSTRAINT "oauth_kv_pkey" PRIMARY KEY ("kind","key")
);
