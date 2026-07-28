# Phase 13 — Media Library

---

## Goal

Users can upload images/videos to Cloudinary, browse them in a media library, and attach them to content — replacing Google Drive for media storage.

## Dependencies

Phase 02 (Content — content items with media_urls field).

## What We Are Building

### 1. Cloudinary Upload Widget

- Upload button opens Cloudinary upload widget
- Supports images (JPG, PNG, WebP) and videos (MP4)
- Shows upload progress
- On success: stores Cloudinary URL and metadata in media table
- Drag-and-drop files onto upload area

### 2. Media Grid

- Grid layout showing all uploaded media
- Thumbnail preview for images, video icon for videos
- Click to select (checkbox or highlight border)
- Multi-select support for batch actions
- Delete (soft delete) media items

### 3. Content ↔ Media Attachment

- In content editor: "Add media" button opens media library browser
- Select media from library → adds URL to `content.media_urls`
- Shows thumbnail previews of attached media
- Remove media from content (removes URL from array, does not delete media)

### 4. Media Reuse

- Same media can be attached to multiple content items
- No duplicate uploads needed

## Data Model

```sql
CREATE TABLE public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  cloudinary_id TEXT NOT NULL,
  url TEXT NOT NULL,
  filename TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  size_bytes INTEGER DEFAULT 0,
  width INTEGER,
  height INTEGER,
  alt_text TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD media in owned workspaces"
  ON public.media FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );
```

## Acceptance Criteria

- [ ] Upload to Cloudinary works with progress indicator
- [ ] Media grid loads with thumbnails
- [ ] Media can be browsed, selected, and deleted
- [ ] Attach media to content works from editor
- [ ] Same media can be attached to multiple posts
- [ ] Remove media from content (does not delete from library)

## Estimated Time

5 days.
