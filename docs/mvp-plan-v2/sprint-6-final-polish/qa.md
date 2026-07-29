# Sprint 6 — QA Checklist

## Empty States (Every Page)
- [ ] Every list/table shows helpful empty state (not blank, not "No data")
- [ ] Empty state explains WHY it's empty
- [ ] Empty state shows WHAT to do next (CTA button or link)

## Loading States (Every Page)
- [ ] Every data fetch shows skeleton matching the layout
- [ ] All drawers show skeleton while loading
- [ ] All forms show disabled state while submitting
- [ ] Skeletons have pulse/shimmer animation

## Error States (Every Page)
- [ ] Server action errors show in toast with human-readable message
- [ ] Fetch errors show inline with retry button
- [ ] 403/unauthorized redirects or shows permission message
- [ ] 404 shows not-found page

## Mobile (375px)
- [ ] No horizontal scroll on any page
- [ ] Content editor: stacks vertically
- [ ] Tables: card layout on mobile (no horizontal scroll)
- [ ] All drawers: full-width on mobile
- [ ] Sidebar: slides over, closes on backdrop click
- [ ] Touch targets ≥ 44×44px
- [ ] All layouts reflow correctly

## Keyboard
- [ ] Tab order logical everywhere
- [ ] Enter submits forms, opens links
- [ ] Escape closes drawers, modals, menus
- [ ] Arrow keys work in lists/dropdowns
- [ ] Visible focus ring on all interactive elements
- [ ] Focus trap inside drawers

## Performance
- [ ] LCP < 2s on all page types
- [ ] No layout shift > 0.1 CLS
- [ ] No render-blocking resources
- [ ] Images have explicit width/height
- [ ] Skeletons reserve layout space (no layout shift when data loads)

## Console
- [ ] Zero console errors on every page
- [ ] Zero unhandled promise rejections

## TypeScript
- [ ] `tsc --noEmit` exits with code 0
- [ ] No `@ts-ignore` or `@ts-expect-error` comments

## Soft Delete
- [ ] Content: deleted_at set, row in DB, excluded from queries
- [ ] Campaign: deleted_at set
- [ ] Workspace: deleted_at set
- [ ] Media: deleted_at set
- [ ] Plans: deleted_at set on archive

## Permissions
- [ ] User sees only own workspace data
- [ ] Cross-workspace URL access returns empty/null
- [ ] Owner pages: 403 for non-admin
- [ ] Public share: read-only, no auth required

## Visual Consistency
- [ ] All toasts use consistent style
- [ ] All buttons use consistent variants
- [ ] All cards use consistent padding/radius
- [ ] Color tokens used everywhere
- [ ] Dark mode works on all pages
- [ ] `prefers-reduced-motion` respected
