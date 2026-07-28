# Phase 03 — AI Assistance

---

## Goal

Users can generate captions, hooks, hashtags, and improve writing using AI directly inside the content editor.

## Dependencies

Phase 02 (Content Creation — editor with caption field).

## What We Are Building

### 1. AI Service Abstraction

- `src/lib/ai/types.ts` — Input/output contracts
- `src/lib/ai/service.ts` — Provider auto-detection (NaraRouter → Mock)
- `src/lib/ai/mock.ts` — Template-based mock responses
- `src/lib/ai/nara.ts` — NaraRouter HTTP client (disabled until URL configured)

### 2. AI Toolbar

- Buttons above caption: "Generate caption", "Generate hook", "Generate hashtags", "Improve writing"
- Loading spinner per button
- Disabled while a request is in flight

### 3. AI Suggestion Drawer

- Slides in below caption textarea
- Shows 3 suggestions for caption/hook/improve, 20 for hashtags
- "Use this suggestion" button per item
- Loading skeleton while generating
- Error state with message
- Close button to dismiss

## Data Model

No new tables. AI interactions are stateless for MVP.

## Acceptance Criteria

- [ ] Each AI button generates valid suggestions
- [ ] Clicking "Use this" inserts text into the caption field
- [ ] Mock mode returns realistic text when NaraRouter is offline
- [ ] AI service can swap provider by changing one import
- [ ] Loading state shows skeleton
- [ ] Error state shows message with retry option
- [ ] Rapid clicking does not trigger multiple requests
- [ ] All states (loading, empty, error, edge cases) are handled
