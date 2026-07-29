# Sprint 6 — Implementation Tasks

## Phase A: Page-by-Page Audit (Day 1)

Walk through every route and fix:

### Auth Pages
- [ ] Login: empty fields, error message, loading state, mobile
- [ ] Register: validation errors, password requirements, loading
- [ ] Reset password: email validation, success message, loading
- [ ] Update password: validation, loading, success

### Client Pages (Dashboard)
- [ ] Content: list loading, editor loading, empty workspace, autosave indicator
- [ ] Calendar: month view loading, empty month, error loading
- [ ] Strategy: wizard step loading, empty strategy, save error
- [ ] Media: grid loading, upload progress, upload error, empty library
- [ ] Campaigns: list loading, empty campaigns, create/edit errors
- [ ] Settings: plan loading, update loading, cancel subscription flow
- [ ] Analytics: card loading, empty data, date range filter, chart loading
- [ ] Dashboard: stats loading, recent activity, quick actions

### Owner Pages
- [ ] Overview: all stat cards loading, empty data
- [ ] Users: table loading, empty, search, filter
- [ ] Workspaces: table loading, empty, search, filter, detail drawer
- [ ] Plans: table loading, empty, create/edit drawer, archive/restore
- [ ] Subscriptions: table loading, empty, detail drawer, change plan
- [ ] Payments: table loading, empty, date filter
- [ ] AI Usage: chart loading, empty data
- [ ] Audit Logs: table loading, empty
- [ ] Feature Flags: list loading, toggle states
- [ ] Settings: section loading, save states
- [ ] Support: ticket list loading, empty
- [ ] System Health: status indicators, loading

### Public Pages
- [ ] Share/[slug]: SSR loading, invalid slug, CTA click
- [ ] Landing page: hero, feature cards, CTA
- [ ] Plans/pricing: comparison table

## Phase B: Mobile Responsive (Day 1-2)

- [ ] Test every page at 375px width
- [ ] Fix any horizontal scroll
- [ ] Ensure all drawers are full-width on mobile
- [ ] Sidebar toggle works correctly on mobile
- [ ] All buttons have 44×44px minimum touch target
- [ ] Tables switch to card layout on small screens

## Phase C: Keyboard + Accessibility (Day 2)

- [ ] Tab order is logical on every page
- [ ] Enter submits forms everywhere
- [ ] Escape closes all drawers and modals
- [ ] Arrow keys work in lists and dropdowns
- [ ] Visible focus ring on all interactive elements
- [ ] Focus trap inside drawers (Tab cycles within)
- [ ] Color contrast ≥ AA on all text
- [ ] `prefers-reduced-motion` respected (no jarring animations)

## Phase D: Performance (Day 2-3)

- [ ] Run Lighthouse on all page types (client, owner, public)
- [ ] Fix render-blocking resources
- [ ] Fix layout shifts (set dimensions on images, skeletons)
- [ ] Optimize largest contentful paint (LCP < 2s)
- [ ] Remove unused JavaScript/CSS
- [ ] Verify code-splitting works (no massive bundles)

## Phase E: Console + TypeScript (Day 3)

- [ ] Open Chrome DevTools on every page, capture errors
- [ ] Fix every console error and unhandled rejection
- [ ] Run `tsc --noEmit` — fix all errors
- [ ] Remove any `@ts-ignore` or `@ts-expect-error` that should be fixed

## Phase F: Soft Delete + Permissions Verification (Day 3)

- [ ] Content soft delete: sets `deleted_at`, row in DB, excluded from queries
- [ ] Campaign soft delete
- [ ] Workspace soft delete
- [ ] Media soft delete
- [ ] Plan soft delete (archive)
- [ ] Owner admin: verify non-admin gets 403 on protected pages
- [ ] Cross-workspace: verify user cannot access another's data via URL

## Phase G: Consistency Pass (Day 3)

- [ ] Toast appears on every create/update/delete action
- [ ] Toast style is consistent (success=green, error=red, info=blue)
- [ ] Button styles consistent (primary, secondary, ghost, danger)
- [ ] Card styles consistent (padding, radius, shadow)
- [ ] Typography consistent (headings, body, captions, labels)
- [ ] Spacing consistent (gap, padding, margin patterns)
- [ ] Color tokens used everywhere (no hardcoded hex colors)
