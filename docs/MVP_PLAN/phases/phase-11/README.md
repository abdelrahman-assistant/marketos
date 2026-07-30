# Phase 11 — Planning & Campaigns

---

## Goal

Users can create campaigns, assign content to them, and view a monthly planning overview — replacing Google Sheets for marketing planning.

## Dependencies

Phase 02 (Content — content items with campaign field).

## What We Are Building

### 1. Campaign CRUD

- Create campaign: name, goal (awareness/conversion/engagement/retention), date range, priority, status
- Campaign list: all campaigns for workspace, sorted by date range
- Edit campaign: update any field
- Delete campaign: soft delete

### 2. Content Assignment

- Content editor: replace text `campaign` field with campaign selector (dropdown of active campaigns)
- Content list: filter by campaign
- Content card: show campaign name badge

### 3. Monthly Planning View

- Campaigns shown on a timeline/calendar for the month
- Each campaign shows: name, date range, post count (assigned content count)
- Click campaign → expand to show assigned posts
- Quick "New post for campaign" button

### 4. Campaign Dashboard

- `/planning` page with:
  - Active campaigns list (status = active, within date range)
  - Upcoming campaigns (future start date)
  - Completed campaigns (past end date)
  - Stats: total campaigns, active, posts this month

## Data Model

```sql
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  goal TEXT NOT NULL DEFAULT 'awareness' CHECK (goal IN ('awareness', 'conversion', 'engagement', 'retention')),
  start_date DATE,
  end_date DATE,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD campaigns in owned workspaces"
  ON public.campaigns FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

-- Phase 11 migration: add FK to content
ALTER TABLE public.content ADD COLUMN campaign_id UUID REFERENCES public.campaigns(id);

CREATE INDEX idx_content_campaign ON public.content(campaign_id);
```

## Acceptance Criteria

- [ ] Campaign CRUD works (create, read, update, soft-delete)
- [ ] Content can be assigned to a campaign via editor
- [ ] Content list filters by campaign
- [ ] Monthly planning view shows campaigns with post counts
- [ ] Old text campaign values preserved during migration
- [ ] Campaign dashboard shows active/upcoming/completed sections

## Estimated Time

5 days.
