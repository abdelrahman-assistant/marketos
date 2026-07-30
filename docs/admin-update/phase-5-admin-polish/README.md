# Phase 5: Admin Polish

**Duration:** 3 days
**Pillar:** Quality

## Phase Goal

Ensure every admin page meets production quality standards: complete state handling, mobile responsiveness, keyboard navigation, performance, accessibility, and security. This is the final quality gate before considering the admin dashboard complete.

## Why This Phase Now

Phases 1-4 implemented all major admin features. Before declaring the admin dashboard complete, we must:
1. **Verify all states** — Every page has loading, empty, and error states
2. **Verify mobile** — All pages work correctly at 375px width
3. **Verify keyboard** — All interactive elements are keyboard-accessible
4. **Verify performance** — All pages load quickly with no layout shifts
5. **Verify accessibility** — All pages meet WCAG AA standards
6. **Verify security** — All pages have proper permission checks and RLS
7. **Verify consistency** — All admin pages follow the same patterns and conventions

## Scope

### Comprehensive Audit of All Admin Pages
- Review every admin page created in Phases 1-4:
  - `/owner/audit-logs`
  - `/owner/content`
  - `/owner/members`
  - `/owner/support`
  - `/owner/ai-usage`
  - `/owner/feature-flags`
  - `/owner/publishing` (dashboard)
  - `/owner/publishing/queue`
  - `/owner/publishing/history`
  - `/owner/publishing/webhooks`
- Plus existing pages that need polish:
  - `/owner/users` (plan update feature)
  - `/owner/workspaces`
  - `/owner/plans`
  - `/owner/subscriptions`
  - `/owner/payments`
  - `/owner/analytics`
  - `/owner/system-health`
  - `/owner/settings`

### Hardening for Each Page
For every admin page, verify and fix:
1. **Loading states** — Skeleton UI matching the actual layout
2. **Empty states** — Helpful message + next action CTA
3. **Error states** — Human-readable error + retry button
4. **Mobile responsive** — No horizontal scroll, touch targets >= 44x44px
5. **Keyboard navigation** — Tab order, Enter submits, Escape closes
6. **Accessibility** — Focus rings, ARIA labels, screen reader support
7. **Performance** — LCP < 2s, no layout shift, skeletons reserve space
8. **Permissions** — Non-admin users get 403
9. **Audit logging** — All mutations create audit log entries
10. **Consistency** — Follows established UI/UX patterns

### Cross-Cutting Improvements
- Shared table components for consistency
- Shared filter/sort/pagination patterns
- Shared drawer patterns
- Shared confirm dialog patterns
- Shared toast patterns
- Dark mode verification on all pages

## Dependencies

- Phase 1 (Audit + Content) — must be complete
- Phase 2 (Members + Support) — must be complete
- Phase 3 (AI + Feature Flags) — must be complete
- Phase 4 (Publishing) — must be complete

## Expected Result

Every admin page:
- Has loading, empty, and error states
- Is fully responsive at 375px
- Is fully keyboard navigable
- Has no console errors
- Has no TypeScript errors
- Has proper permission checks
- Has audit logging for all mutations
- Follows established patterns
- Meets accessibility standards
- Meets performance standards

## Definition of Done

- [ ] All admin pages have loading states
- [ ] All admin pages have empty states with helpful messages
- [ ] All admin pages have error states with retry
- [ ] All admin pages are mobile responsive (375px)
- [ ] All admin pages have keyboard navigation
- [ ] All admin pages have focus rings on interactive elements
- [ ] All admin pages have ARIA labels where appropriate
- [ ] All admin pages have no console errors
- [ ] All admin pages pass TypeScript compilation
- [ ] All admin pages have permission checks (403 for non-admins)
- [ ] All admin mutations create audit log entries
- [ ] All admin pages follow established UI/UX patterns
- [ ] All admin pages have dark mode support
- [ ] All admin pages have LCP < 2s
- [ ] All admin pages have no layout shift
- [ ] All admin pages have skeletons that reserve space
- [ ] Zero TypeScript errors across all admin code
- [ ] Zero console errors across all admin pages
- [ ] QA checklist passed
- [ ] Retrospective written

## Risks

- **Scope creep** — This phase could expand indefinitely; must stay focused on verification and minor fixes only
- **Regression** — Fixing one page might break another; need comprehensive testing

## Architecture Notes

### Verification Approach
1. **Automated checks** — Run `tsc --noEmit` on all admin code
2. **Manual verification** — Check each page against the checklist
3. **Cross-page consistency** — Ensure all pages follow the same patterns

### Fix Strategy
- Create a shared checklist and verify each page against it
- Fix issues in batches (e.g., fix all loading states, then all empty states)
- Document patterns for future admin pages

### Patterns to Verify
- Table patterns: sortable headers, pagination, bulk selection
- Filter patterns: dropdowns, search, date ranges
- Drawer patterns: open/close, backdrop, Escape key
- Confirm dialog patterns: title, message, buttons, loading
- Toast patterns: success, error, info
- Skeleton patterns: matching layout, pulse animation
- Empty state patterns: icon, title, description, CTA
- Error state patterns: icon, title, description, retry button

### Performance Standards
- LCP < 2s for all admin pages
- No layout shift (CLS < 0.1)
- Skeletons reserve correct space
- Images have explicit width/height
- No render-blocking resources

### Accessibility Standards
- All interactive elements have focus ring (2px solid primary color)
- Tab order is logical
- Enter submits forms
- Escape closes drawers/dialogs
- ARIA labels on icons and custom controls
- Screen reader announces state changes
- Color contrast meets WCAG AA
