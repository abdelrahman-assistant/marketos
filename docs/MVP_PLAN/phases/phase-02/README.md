# Phase 02 — Content Creation

---

## Goal

A user can write, edit, organize, and manage marketing content inside MarketOS. This replaces Google Docs for caption drafting.

## Dependencies

Phase 01 (Auth + Workspace + Navigation Shell).

## What We Are Building

### 1. Content List

- Left panel showing all content for the current workspace
- Each item shows: title (or first line), platform icon, status badge, last edited time
- Sort by: last edited, status, platform
- Filter by: status, platform
- Search by title

### 2. Content Editor

- Right panel (or full page on mobile) for editing a content item
- Fields: Title, Caption (textarea), Platform (dropdown), Status (dropdown)
- Autosave on every field change (debounced 2 seconds)
- "Saving..." / "Saved" indicator

### 3. Create / Delete

- "New Content" button in the header
- Delete with confirmation dialog (soft delete — sets deleted_at)

### 4. Status Workflow

- Status options: Idea → Draft → Ready → Archived
- Visual status badge on each content card
- Status dropdown in editor

## Data Model

```sql
CREATE TABLE public.content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'instagram' CHECK (platform IN ('instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads')),
  status TEXT NOT NULL DEFAULT 'idea' CHECK (status IN ('idea', 'draft', 'ready', 'scheduled', 'published', 'archived')),
  campaign TEXT NOT NULL DEFAULT '',
  tags TEXT[] DEFAULT '{}',
  media_urls TEXT[] DEFAULT '{}',
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_content_workspace ON public.content(workspace_id);
CREATE INDEX idx_content_status ON public.content(status);
CREATE INDEX idx_content_scheduled ON public.content(scheduled_at);

ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view content in owned workspaces"
  ON public.content FOR SELECT
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can insert content in owned workspaces"
  ON public.content FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can update content in owned workspaces"
  ON public.content FOR UPDATE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Users can soft-delete content in owned workspaces"
  ON public.content FOR DELETE
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
```

## Acceptance Criteria

- [ ] User sees empty state with "Create your first post" when no content exists
- [ ] User can create new content (title + caption + platform)
- [ ] User can edit any field in the content editor
- [ ] User can delete content (soft delete — appears in list until refresh)
- [ ] Autosave shows "Saving..." then "Saved" for every field change
- [ ] Content list updates immediately after create/edit/delete
- [ ] Filter by status works
- [ ] Filter by platform works
- [ ] Status workflow: idea → draft → ready
- [ ] Platform selector shows: Instagram, Facebook, LinkedIn, TikTok, X, Threads
- [ ] Content persists after page refresh
- [ ] All states (loading, empty, error, edge cases) are handled

## Estimated Time

4 days.
