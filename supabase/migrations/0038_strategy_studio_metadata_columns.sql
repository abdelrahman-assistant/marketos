-- Strategy Studio: metadata columns required by the save path
-- Additive + idempotent. Safe to run on top of 0036 + 0037.
-- Fixes: saving a strategy fails with "column ... does not exist" for
-- brand_name / logo_url / industry (never defined) and the new
-- pain_points / goals_text / kpis / duration / writing_style fields.

ALTER TABLE public.strategy
  ADD COLUMN IF NOT EXISTS brand_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS industry TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pain_points TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS goals_text TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS kpis TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS duration TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS writing_style TEXT NOT NULL DEFAULT '';
