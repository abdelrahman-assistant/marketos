# Phase 06 — Task Breakdown

---

## Task 6.1: Audit Every Page

Walk through every page and document what's missing:

- Login, Register, Reset Password, Update Password
- Workspace Create
- Content List + Content Editor
- Calendar
- Strategy
- Settings

For each page, check: loading state, empty state, error state, mobile layout, keyboard nav.

## Task 6.2: Add Missing States

Go through the audit findings and add:

- Skeleton components for every data-fetching view
- Empty state messages with clear next actions
- Error boundaries and error messages with retry options
- Toast notifications for all mutations

## Task 6.3: Mobile Responsiveness

- Test all pages at 375px width
- Fix any horizontal scroll
- Ensure touch targets are >= 44px
- Test sidebar collapse/expand
- Test mobile navigation full flow (login → workspace → content → calendar)

## Task 6.4: Keyboard Navigation

- Tab order is logical on every form
- Enter submits forms
- Escape closes drawers/modals/dialogs
- Arrow keys work in lists (content list, calendar events)
- Visible focus ring on all interactive elements
- Test with keyboard-only navigation

## Task 6.5: Performance Audit

- Check LCP on every page (target < 2s)
- Remove render-blocking resources
- Check for unnecessary re-renders
- Verify images are lazy-loaded
- Verify code-splitting works

## Task 6.6: Permission & Security Audit

- Verify RLS policies on all tables
- Test cross-workspace access (should return empty/null)
- Verify soft delete is used everywhere (no hard deletes)
- Check that environment variables are not exposed to client

## Task 6.7: Edge Case Testing

- Empty workspace (no content, no strategy)
- 1000+ content items (pagination or virtualization)
- Rapid double-click on all action buttons
- Network offline (graceful degradation)
- Very long titles/captions (truncation, scrolling)
- Special characters (Arabic, emoji, XSS attempts)
- Browser back/forward navigation

## Task 6.8: Fix All Console/TS/ESLint Errors

- `npm run lint` — fix all warnings/errors
- `npx tsc --noEmit` — fix all type errors
- Check browser console on every page
- Fix all unhandled promise rejections

## Task 6.9: Run Full QA

- Run QA checklist for every phase (01-05)
- Run the cross-cutting hardening checklist
- Fix any remaining issues
