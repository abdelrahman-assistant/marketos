# Phase 09 — QA Checklist

---

## Meta OAuth Connection

- [ ] "Connect Facebook" button opens Meta OAuth dialog
- [ ] After approval, redirect back to MarketOS
- [ ] Account appears in connected accounts list
- [ ] Account name and platform display correctly
- [ ] Disconnect removes account
- [ ] Expired token shows reconnection prompt

## Publishing Queue

- [ ] Content with scheduled_at = today and status = 'scheduled' enters queue
- [ ] Queue processes posts correctly to Meta Graph API
- [ ] Published content status changes to 'published'
- [ ] Published post URL stored in publish_logs
- [ ] Failed post shows error message
- [ ] Retry button works for failed posts

## Publishing History

- [ ] History shows all published/failed posts
- [ ] Can filter by status
- [ ] Post URL links to actual Facebook/Instagram post
- [ ] Clear distinction between published and failed

## Plan Gating

- [ ] Free users see "Upgrade to publish" instead of connect
- [ ] Free users cannot trigger "Publish now"
- [ ] Starter users can connect and publish

## States

- [ ] Loading: skeleton accounts list
- [ ] Empty: "No accounts connected"
- [ ] Error (OAuth fails): error message with retry
- [ ] Error (publish fails): logged in publish_logs with error

## Edge Cases

- [ ] Token expires mid-publish — handled gracefully
- [ ] Facebook post fails due to content policy — error shown
- [ ] Multiple accounts connected — user can select which to publish to
- [ ] Schedule time in past — publishes immediately on queue run

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
