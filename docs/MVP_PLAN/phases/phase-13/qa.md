# Phase 13 — QA Checklist

---

## Upload

- [ ] Upload button opens Cloudinary widget
- [ ] Image upload succeeds
- [ ] Video upload succeeds
- [ ] Progress shown during upload
- [ ] Success saves to media table
- [ ] Error shows failure message with retry
- [ ] Drag-and-drop upload works

## Media Grid

- [ ] Grid shows all uploaded media
- [ ] Thumbnails render correctly (images, videos)
- [ ] Click selects media (checkmark overlay)
- [ ] Multi-select works
- [ ] Delete selected (soft delete) — confirmation dialog
- [ ] Empty state when no media

## Content Attachment

- [ ] "Add media" button in content editor
- [ ] Media browser opens with grid
- [ ] Select and attach adds URLs to content
- [ ] Attached media shown as thumbnails
- [ ] Remove from content removes URL (not from library)
- [ ] Content saves media_urls correctly

## States

- [ ] Loading: skeleton grid
- [ ] Empty: "Upload your first file" with CTA
- [ ] Error (upload fails): toast with message
- [ ] Error (load fails): error with retry
- [ ] Uploading single file: progress shown
- [ ] Uploading multiple files: queue handled

## Edge Cases

- [ ] Upload very large file (50MB+) — handled
- [ ] Upload unsupported file type — rejected with message
- [ ] Same media attached to 10+ content items — works
- [ ] Delete media that is attached to content — content keeps URL, media hidden from library
- [ ] Very long filename — truncates display

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
