-- Soft-delete support for strategies (removed cards disappear from My Strategies)
ALTER TABLE public.strategy ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS strategy_deleted_at_idx ON public.strategy (deleted_at);
