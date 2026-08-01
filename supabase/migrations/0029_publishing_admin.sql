-- 0029: Publishing — add canceled status to publish_logs

-- Add 'canceled' to publish_logs status constraint
alter table public.publish_logs
  drop constraint if exists publish_logs_status_check;

alter table public.publish_logs
  add constraint publish_logs_status_check
  check (status in ('queued', 'publishing', 'published', 'failed', 'canceled'));
