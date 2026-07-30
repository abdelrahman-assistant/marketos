# Phase 03 — Task Breakdown

---

## Task 3.1: AI Types & Contracts

- Define `AiActionType`, `AiInput`, `AiOutput`, `AiProvider` in `types.ts`
- Create provider interface pattern

## Task 3.2: Mock AI Provider

- Template-based mock responses per platform
- Random fill for placeholders ({action}, {audience}, etc.)
- 600-1000ms artificial latency

## Task 3.3: NaraRouter Provider

- HTTP client to `NARA_ROUTER_URL/api/generate`
- Graceful fallback to mock when URL is empty

## Task 3.4: AI Service Facade

- Auto-detect best available provider
- `generateAiSuggestions(input)` entry point

## Task 3.5: AI Toolbar Component

- 4 action buttons (caption, hook, hashtags, improve)
- Loading state per button
- Disable while any request is in flight

## Task 3.6: AI Suggestion Drawer

- Display suggestions with "Use this" action
- Loading skeleton (3 cards)
- Error state
- Close button

## Task 3.7: Integrate into ContentEditor

- Place AI toolbar above caption textarea
- Show suggestion drawer below caption
- Handle "Use this" → insert into caption (replace, prepend, or append)
- Reset AI state when switching content items (via `key` prop)

## Task 3.8: QA

- Run QA checklist
- Fix all issues
- Verify zero console/TS/ESLint errors
