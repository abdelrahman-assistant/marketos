# Phase 09 — Publishing (Meta)

---

## Goal

Users can connect a Facebook/Instagram account and auto-publish scheduled content — the primary upgrade trigger from Free to Paid.

## Dependencies

Phase 02 (Content), Phase 05 (Calendar), Phase 08 (Monetization — publishing is a paid feature).

## What We Are Building

### 1. Meta OAuth Connection

- "Connect Facebook/Instagram" button in settings
- Opens Meta OAuth popup/redirect
- Stores access token, account name, account ID, expiry
- Shows connected accounts list with reconnect option
- Token refresh handling (short-lived → long-lived)

### 2. Publishing Queue

- Background process (or edge function) that reads:
  ```sql
  SELECT * FROM content
  WHERE scheduled_at <= now()
    AND scheduled_at > now() - interval '1 day'
    AND status = 'scheduled'
    AND deleted_at IS NULL;
  ```
- For each item: create post on connected Meta account
- Update `publish_logs` with status (queued → publishing → published → failed)
- Runs on a cron or on-demand trigger

### 3. Publishing History

- List of published posts with: content title, platform, published time, post URL, status
- Failed posts: error message + retry button

### 4. Publishing Status on Content

- `publish_logs` linked to content items
- Content editor shows publishing status: "Scheduled", "Queued", "Publishing", "Published", "Failed"
- Status badge updates in content list and calendar

## Data Model

```sql
CREATE TABLE public.connected_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  platform TEXT NOT NULL, -- 'facebook', 'instagram'
  account_name TEXT NOT NULL,
  account_id TEXT NOT NULL,
  access_token TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'expired', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.publish_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES public.content(id) ON DELETE CASCADE,
  connected_account_id UUID NOT NULL REFERENCES public.connected_accounts(id),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'publishing', 'published', 'failed')),
  platform_post_id TEXT,
  platform_post_url TEXT,
  error_message TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

ALTER TABLE public.connected_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publish_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage connected accounts in owned workspaces"
  ON public.connected_accounts FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can view publish logs in owned workspaces"
  ON public.publish_logs FOR SELECT
  USING (
    content_id IN (
      SELECT id FROM public.content WHERE workspace_id IN (
        SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      )
    )
  );
```

## Acceptance Criteria

- [ ] Meta/Facebook account connection works end-to-end via OAuth
- [ ] Connected account appears in settings with status
- [ ] Content with `scheduled_at` = today moves to publishing queue
- [ ] Published content has status='published' and post URL stored
- [ ] Failed publishing shows error message and retry button
- [ ] Free users see "Upgrade to publish" instead of connect button
- [ ] Publish logs show history of all posts

## Estimated Time

10 days.
