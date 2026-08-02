-- Drop legacy "planning_id" column from planning_shares.
-- Some remote databases created planning_shares from an older pre-document schema
-- where the share referenced a single planning sheet via "planning_id NOT NULL".
-- Shares are document-level now, and the app only inserts document_id/public_id,
-- so this legacy column breaks inserts. Safe to re-run.

-- Best-effort backfill: if legacy rows referenced a planning item, map them to its document.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'planning_shares' AND column_name = 'planning_id'
  ) THEN
    UPDATE public.planning_shares s
    SET document_id = pi.document_id
    FROM public.planning_items pi
    WHERE s.document_id IS NULL AND pi.id = s.planning_id;
  END IF;
END $$;

ALTER TABLE public.planning_shares DROP COLUMN IF EXISTS planning_id;
