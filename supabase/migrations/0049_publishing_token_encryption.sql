-- 0049: Store encrypted refresh tokens for connected accounts

ALTER TABLE public.connected_accounts
  ADD COLUMN IF NOT EXISTS refresh_token TEXT;
