-- 0035: Content Studio MVP — Meta-only, remove unsupported metadata & statuses

-- Normalize legacy statuses into the supported set: draft / scheduled / published
update public.content
set status = 'draft'
where status in ('idea', 'ready', 'archived');

alter table public.content
  drop constraint if exists content_status_check;

alter table public.content
  add constraint content_status_check
  check (status in ('draft', 'scheduled', 'published'));

-- Dead columns after the studio redesign (nothing reads or writes them anymore)
alter table public.content
  drop column if exists tags,
  drop column if exists metadata,
  drop column if exists campaign;
