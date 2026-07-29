# Sprint 2: Publishing — Meta

**Duration:** 10 days
**Original Phase:** Phase 9
**Pillar:** Monetize

## Sprint Goal

Users can connect a Facebook/Instagram account and auto-publish scheduled content. This is the core premium feature that justifies paid plans.

## Why This Sprint Now

Publishing is the primary upgrade trigger. Free users can create and schedule content, but must copy-paste to publish. Paid users get one-click auto-publishing. Without publishing, there is no reason to pay.

## Scope

- Meta OAuth connection flow (Facebook + Instagram)
- Connected accounts management (list, reconnect, disconnect)
- Publishing queue (scheduled content queued for auto-publish)
- Publishing history (published posts with results)
- Failed post management (error message + retry)
- Publishing status on content items (Queued → Publishing → Published → Failed)
- Free user gating: "Upgrade to publish" overlay
- **Hardening included**: all states, error handling for Meta API failures, token expiry, rate limits

## Dependencies

- Phase 2 (Content) — content to publish
- Phase 5 (Calendar) — scheduled_at dates for publishing
- Sprint 1 (Plans/Subscriptions) — feature gating works

## Expected Result

1. User connects Facebook/Instagram via OAuth
2. Content with `scheduled_at` = today and `status` = 'ready' moves to publishing queue
3. Publishing service processes queued items and publishes via Meta Graph API
4. Published content has status 'published', post URL stored
5. Failed posts show error message with retry button
6. Free users see "Upgrade to publish" overlay on publishing features

## Definition of Done

- [ ] Meta OAuth flow works end-to-end
- [ ] Connected accounts list shows status, reconnect option
- [ ] Publishing queue processes scheduled content
- [ ] Published content shows post URL
- [ ] Failed posts show error message + retry
- [ ] Free users see upgrade gate
- [ ] Token expiry handled gracefully
- [ ] All states: loading, empty, error, edge cases
- [ ] Mobile responsive
- [ ] Zero console errors
- [ ] TypeScript compiles clean

## Risks

- **Meta API changes** — pin a specific Graph API version
- **OAuth token expiration** — implement refresh or graceful degradation
- **Rate limiting** — implement backoff strategy
- **Content format mismatch** — Instagram vs Facebook post formats differ
