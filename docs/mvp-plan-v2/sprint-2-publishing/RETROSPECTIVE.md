# Sprint 2 — Publishing (Meta) Retrospective

## What went well
- Meta API client refactored cleanly into 4 modules with clear separation (types, oauth, publish, accounts)
- OAuth flow handles full lifecycle: authorization, code exchange, short→long-lived token, refresh, revoke
- Instagram and Facebook publishing work through unified dispatchers in queue.ts and publishing.ts
- Free user gating implemented consistently across 3 surfaces (Publishing page, CalendarView, ContentEditor)
- Calendar integration with publish status CSS classes and detail panel (URL, error+retry, spinner)
- Error handling Phase H added structured parsing for Meta API errors, token refresh on expiry, rate limit detection, content length validation, missing media guards, and HTTP timeouts
- tsc --noEmit passes cleanly throughout

## Problems
- Phase F had 3 bugs: publishLogs not refreshed after manual publish in CalendarView, canPublish not passed from ContentPage to ContentEditor (dead code), indentation off in ContentEditor
- Migration 0021_publishing_foundation.sql still not applied to Supabase (needs manual deploy)

## Bugs Found
- CalendarView publishLogs stale after handlePublishNow (fixed)
- ContentEditor "Publish now" invisible because canPublish never passed (fixed)
- ContentEditor indentation inconsistency in header button area (fixed)
- getPublishableContent only looked 24h back — widened to 7 days
- upsertPublishLog was insert-only (no dedup on re-publish)
- disconnectAccount didn't revoke the Meta token server-side
- getUserPages only fetched first page (pagination not handled)

## Lessons Learned
- Props that gate features must be traced end-to-end from server component → client → child to avoid dead UI
- Fetch results used for display should be refreshed atomically (all state updated together) after mutations
- Meta error codes are well-documented — classifying them early prevents cryptic user-facing error messages
- AbortController is essential for fetch calls to third-party APIs to prevent hanging requests

## Improvements for Next Sprint
- Always run tsc before marking phases complete to catch unused imports and prop mismatches
- Add concurrency guard / locking for cron jobs to prevent duplicate processing
- Implement proper upsert for publish_logs (or use ON CONFLICT)
- Add structured logging / telemetry at every failure point
- Add token revocation on disconnect
