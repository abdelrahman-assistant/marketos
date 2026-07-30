# Phase 5 — Implementation Tasks

## Phase A: Loading States Audit (Day 1)

- [ ] Create comprehensive loading states checklist:
  - Every data fetch shows skeleton
  - Skeletons match actual layout (same dimensions)
  - Skeletons have pulse/shimmer animation
  - Multiple skeletons don't cause layout issues

- [ ] Audit all admin pages for loading states:
  - [ ] /owner/audit-logs
  - [ ] /owner/content
  - [ ] /owner/members
  - [ ] /owner/support
  - [ ] /owner/ai-usage
  - [ ] /owner/feature-flags
  - [ ] /owner/publishing
  - [ ] /owner/publishing/queue
  - [ ] /owner/publishing/history
  - [ ] /owner/publishing/webhooks
  - [ ] /owner/users
  - [ ] /owner/workspaces
  - [ ] /owner/plans
  - [ ] /owner/subscriptions
  - [ ] /owner/payments
  - [ ] /owner/analytics
  - [ ] /owner/system-health
  - [ ] /owner/settings

- [ ] Fix any missing or incorrect loading states:
  - Add skeleton components where missing
  - Ensure skeletons match layout
  - Ensure skeletons have animation
  - Test loading states on slow connections

---

## Phase B: Empty States Audit (Day 1)

- [ ] Create comprehensive empty states checklist:
  - Every list/table shows empty state when no data
  - Empty state has icon, title, description
  - Empty state has CTA when appropriate
  - Empty state explains WHY it's empty
  - Empty state explains WHAT to do next

- [ ] Audit all admin pages for empty states:
  - Same page list as Phase A

- [ ] Fix any missing or unhelpful empty states:
  - Add empty state components where missing
  - Improve empty state messages to be more helpful
  - Add CTAs where appropriate (e.g., "Create your first X")
  - Ensure empty states are consistent across pages

---

## Phase C: Error States Audit (Day 1-2)

- [ ] Create comprehensive error states checklist:
  - Every data fetch shows error state on failure
  - Error state has icon, title, description
  - Error state has retry button
  - Error messages are human-readable
  - Error state doesn't break layout

- [ ] Audit all admin pages for error states:
  - Same page list as Phase A

- [ ] Fix any missing or inadequate error states:
  - Add error state handling where missing
  - Ensure error messages are human-readable (not raw DB errors)
  - Add retry buttons where appropriate
  - Ensure error states don't break layout

---

## Phase D: Mobile Responsive Audit (Day 2)

- [ ] Create comprehensive mobile checklist (375px width):
  - No horizontal scroll on any page
  - All touch targets >= 44x44px
  - Tables scroll horizontally or switch to card layout
  - Filters stack vertically on small screens
  - Drawers are full-width on mobile
  - Sidebar slides over on mobile
  - All text is readable without zooming

- [ ] Audit all admin pages for mobile responsiveness:
  - Same page list as Phase A
  - Test at exactly 375px width
  - Test on actual mobile device if possible

- [ ] Fix any mobile issues:
  - Fix horizontal scroll issues
  - Increase touch target sizes
  - Adjust table layouts for mobile
  - Fix filter stacking
  - Ensure drawer full-width
  - Ensure text readability

---

## Phase E: Keyboard Navigation Audit (Day 2)

- [ ] Create comprehensive keyboard checklist:
  - Tab order is logical on every page
  - Enter submits forms
  - Escape closes drawers and dialogs
  - Arrow keys work in lists and dropdowns
  - Focus ring visible on all interactive elements
  - Focus trap inside drawers (Tab cycles within)

- [ ] Audit all admin pages for keyboard navigation:
  - Same page list as Phase A
  - Test with keyboard only (no mouse)

- [ ] Fix any keyboard issues:
  - Fix tab order where illogical
  - Ensure Enter submits forms
  - Ensure Escape closes drawers/dialogs
  - Add focus rings where missing
  - Add focus trap to drawers

---

## Phase F: Accessibility Audit (Day 2-3)

- [ ] Create comprehensive accessibility checklist:
  - All interactive elements have focus ring (2px solid primary)
  - All images have alt text
  - All icons have ARIA labels or are decorative
  - All form inputs have labels
  - All custom controls have ARIA attributes
  - Color contrast meets WCAG AA
  - Screen reader announces state changes

- [ ] Audit all admin pages for accessibility:
  - Same page list as Phase A
  - Use browser accessibility tools
  - Use screen reader if available

- [ ] Fix any accessibility issues:
  - Add focus rings where missing
  - Add alt text to images
  - Add ARIA labels to icons
  - Add labels to form inputs
  - Fix color contrast issues
  - Add ARIA live regions for state changes

---

## Phase G: Performance Audit (Day 3)

- [ ] Create comprehensive performance checklist:
  - LCP < 2s on all pages
  - No layout shift (CLS < 0.1)
  - No render-blocking resources
  - Images have explicit width/height
  - Skeletons reserve correct space
  - Bundle size reasonable

- [ ] Audit all admin pages for performance:
  - Same page list as Phase A
  - Use Lighthouse or WebPageTest
  - Test on slow 3G connection

- [ ] Fix any performance issues:
  - Optimize images
  - Add explicit dimensions
  - Fix layout shift issues
  - Ensure skeletons reserve space
  - Optimize queries

---

## Phase H: Permission + Security Audit (Day 3)

- [ ] Create comprehensive security checklist:
  - Non-admin users get 403 on all admin pages
  - Non-admin users get 403 on all admin API endpoints
  - All mutations check `requirePlatformAdmin()`
  - All mutations create audit log entries
  - No hardcoded values in admin code
  - No secrets exposed in admin UI
  - RLS policies verified on all tables

- [ ] Audit all admin pages and actions:
  - All pages in Phase A list
  - All server actions in admin-*.ts files

- [ ] Fix any security issues:
  - Add missing permission checks
  - Add missing audit logging
  - Remove hardcoded values
  - Hide secrets from UI
  - Verify RLS policies

---

## Phase I: Consistency Audit (Day 3)

- [ ] Create comprehensive consistency checklist:
  - All tables follow same pattern (sortable headers, pagination)
  - All filters follow same pattern (dropdowns, search, date ranges)
  - All drawers follow same pattern (open/close, backdrop, Escape)
  - All confirm dialogs follow same pattern
  - All toasts follow same pattern
  - All buttons follow same variants
  - All cards follow same styling
  - All badges follow same styling

- [ ] Audit all admin pages for consistency:
  - Same page list as Phase A
  - Compare against established patterns

- [ ] Fix any consistency issues:
  - Standardize table patterns
  - Standardize filter patterns
  - Standardize drawer patterns
  - Standardize dialog patterns
  - Standardize toast patterns

---

## Phase J: Final Verification (Day 3)

- [ ] Run `tsc --noEmit` on entire codebase:
  - Fix any TypeScript errors
  - Ensure zero errors

- [ ] Run full QA on all admin pages:
  - Verify all checklists pass
  - Fix any remaining issues

- [ ] Manual walkthrough of every admin page:
  - Test every feature
  - Test every state
  - Test every edge case
  - Verify no console errors

- [ ] Performance test on all admin pages:
  - Verify LCP < 2s
  - Verify no layout shift
  - Verify no console errors

- [ ] Security test on all admin pages:
  - Verify 403 for non-admins
  - Verify audit logging
  - Verify no hardcoded values

- [ ] Write Phase 5 retrospective
- [ ] Update ROADMAP.md to mark admin update complete
- [ ] Update CURRENT_SPRINT.md if applicable
