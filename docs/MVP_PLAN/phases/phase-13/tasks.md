# Phase 13 — Task Breakdown

---

## Task 13.1: Media Table Migration

- Run media SQL from README.md
- Create `src/lib/actions/media.ts`:
  - `getMedia(workspaceId)` — all non-deleted media, ordered by created_at DESC
  - `createMedia(workspaceId, data)` — insert after Cloudinary upload
  - `deleteMedia(id)` — soft delete

## Task 13.2: Cloudinary Upload Setup

- Configure Cloudinary upload widget with signed/unsigned upload preset
- Create `lib/cloudinary.ts` with upload configuration
- Environment variables: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, upload preset
- Upload returns: cloudinary_id, url, width, height, bytes, format

## Task 13.3: Media Upload Component

- Upload button with Cloudinary widget integration
- Progress indicator during upload
- On success: save to media table, add to grid
- Error state: upload failed message with retry
- Drag-and-drop zone for files
- Supported file types: image/jpeg, image/png, image/webp, video/mp4

## Task 13.4: Media Library Page

- `/media` page with grid layout
- Thumbnails: images show preview, videos show play icon overlay
- Click to select (checkbox overlay)
- Selected state: blue border + checkmark
- Multi-select toolbar: "Delete selected" (with confirmation)
- Empty state: "No media yet. Upload your first file."
- Loading: skeleton grid with gray squares

## Task 13.5: Content Media Browser

- In `ContentEditor.tsx`, "Add media" button above caption (or in a toolbar)
- Opens a media browser drawer/lightbox
- Grid of media items, click to select/deselect
- "Attach selected" button → adds URLs to `content.media_urls`
- Shows attached media as thumbnails below the editor
- "Remove" button per attached item (removes URL from array, not from library)

## Task 13.6: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
- Test upload, browse, attach, remove flow end-to-end
