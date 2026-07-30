# Phase 5 — QA Checklist

This is a comprehensive checklist to verify every admin page meets production quality standards.

---

## Global Checks (All Admin Pages)

### Loading States
- [ ] Page shows skeleton while data is loading
- [ ] Skeleton matches actual layout dimensions
- [ ] Skeleton has pulse/shimmer animation
- [ ] Multiple loading states don't cause layout issues
- [ ] Loading state disappears when data loads
- [ ] Loading state reappears on refetch

### Empty States
- [ ] Empty state shows when no data exists
- [ ] Empty state has icon
- [ ] Empty state has title
- [ ] Empty state has description
- [ ] Empty state has CTA when appropriate
- [ ] Empty state explains WHY it's empty
- [ ] Empty state explains WHAT to do next
- [ ] Empty state doesn't break layout

### Error States
- [ ] Error state shows when data fetch fails
- [ ] Error state has icon
- [ ] Error state has title
- [ ] Error state has human-readable description
- [ ] Error state has retry button
- [ ] Retry button reloads data
- [ ] Error state doesn't break layout

### Mobile Responsive (375px)
- [ ] No horizontal scroll on page
- [ ] All touch targets >= 44x44px
- [ ] Tables scroll horizontally or use card layout
- [ ] Filters stack vertically
- [ ] Drawers are full-width
- [ ] Sidebar slides over (if applicable)
- [ ] All text is readable without zooming
- [ ] All interactive elements are accessible

### Keyboard Navigation
- [ ] Tab order is logical
- [ ] Enter submits forms
- [ ] Escape closes drawers
- [ ] Escape closes dialogs
- [ ] Arrow keys work in lists
- [ ] Arrow keys work in dropdowns
- [ ] Focus ring visible on all interactive elements
- [ ] Focus trap inside drawers (Tab cycles within)

### Accessibility
- [ ] All interactive elements have focus ring (2px solid primary)
- [ ] All images have alt text
- [ ] All icons have ARIA labels or are decorative
- [ ] All form inputs have labels
- [ ] All custom controls have ARIA attributes
- [ ] Color contrast meets WCAG AA
- [ ] Screen reader announces state changes

### Performance
- [ ] LCP < 2s
- [ ] No layout shift (CLS < 0.1)
- [ ] No render-blocking resources
- [ ] Images have explicit width/height
- [ ] Skeletons reserve correct space

### Permissions
- [ ] Non-admin user redirected from page
- [ ] Non-admin user gets 403 on API endpoints
- [ ] Admin user can access page
- [ ] Admin user can perform all actions

### Audit Logging
- [ ] All mutations create audit log entries
- [ ] Audit logs have correct action names
- [ ] Audit logs have correct target types
- [ ] Audit logs have correct target IDs
- [ ] Audit logs have correct metadata

### TypeScript
- [ ] No TypeScript errors on page
- [ ] No TypeScript errors in related files

### Console
- [ ] Zero console errors
- [ ] Zero console warnings (except Next.js dev warnings)

---

## Per-Page Checklists

Run the Global Checks above for each of these pages:

### Phase 1 Pages
- [ ] /owner/audit-logs
- [ ] /owner/content

### Phase 2 Pages
- [ ] /owner/members
- [ ] /owner/support

### Phase 3 Pages
- [ ] /owner/ai-usage
- [ ] /owner/feature-flags

### Phase 4 Pages
- [ ] /owner/publishing
- [ ] /owner/publishing/queue
- [ ] /owner/publishing/history
- [ ] /owner/publishing/webhooks

### Existing Pages (verify polish)
- [ ] /owner/users
- [ ] /owner/workspaces
- [ ] /owner/plans
- [ ] /owner/subscriptions
- [ ] /owner/payments
- [ ] /owner/analytics
- [ ] /owner/system-health
- [ ] /owner/settings

---

## Specific Page Checks

### Pages with Tables
- [ ] Table has sortable headers
- [ ] Sort indicators show current direction
- [ ] Clicking header toggles sort direction
- [ ] Multiple sorts work correctly
- [ ] Pagination shows correct page numbers
- [ ] Pagination shows total count
- [ ] Clicking next/previous changes page
- [ ] Direct page input works
- [ ] Page size can be changed
- [ ] Pagination resets to page 1 when filters change

### Pages with Filters
- [ ] Filter dropdowns work correctly
- [ ] Search input debounces correctly
- [ ] Search clears when input is empty
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all data
- [ ] Filter changes reset pagination

### Pages with Drawers
- [ ] Drawer opens when action is clicked
- [ ] Drawer shows correct content
- [ ] Drawer closes with X button
- [ ] Drawer closes with Escape key
- [ ] Drawer closes on backdrop click
- [ ] Drawer has focus trap
- [ ] Drawer is full-width on mobile

### Pages with Confirm Dialogs
- [ ] Dialog opens when destructive action is clicked
- [ ] Dialog shows title
- [ ] Dialog shows message
- [ ] Dialog shows Cancel button
- [ ] Dialog shows Confirm button
- [ ] Confirm button has appropriate style (danger for destructive)
- [ ] Dialog closes on Cancel
- [ ] Dialog closes on Confirm (after action)
- [ ] Dialog shows loading state during action

### Pages with Charts
- [ ] Charts render without errors
- [ ] Charts are responsive
- [ ] Charts show loading state
- [ ] Charts show empty state
- [ ] Charts have ARIA labels

---

## Cross-Page Consistency

### Tables
- [ ] All tables have consistent styling
- [ ] All tables have consistent header styling
- [ ] All tables have consistent row styling
- [ ] All tables have consistent hover styling
- [ ] All tables have consistent sortable header indicators

### Filters
- [ ] All filter dropdowns have consistent styling
- [ ] All search inputs have consistent styling
- [ ] All date pickers have consistent styling
- [ ] All filter labels have consistent styling

### Drawers
- [ ] All drawers have consistent styling
- [ ] All drawers have consistent header styling
- [ ] All drawers have consistent close button
- [ ] All drawers have consistent backdrop

### Confirm Dialogs
- [ ] All dialogs have consistent styling
- [ ] All dialogs have consistent button styling
- [ ] All dialogs have consistent spacing

### Toasts
- [ ] All toasts have consistent styling
- [ ] All toasts have consistent duration
- [ ] All toasts have consistent positioning

### Buttons
- [ ] All primary buttons have consistent styling
- [ ] All secondary buttons have consistent styling
- [ ] All danger buttons have consistent styling
- [ ] All ghost buttons have consistent styling

### Cards
- [ ] All cards have consistent styling
- [ ] All cards have consistent padding
- [ ] All cards have consistent border radius
- [ ] All cards have consistent shadow

### Badges
- [ ] All badges have consistent styling
- [ ] All badges have consistent padding
- [ ] All badges have consistent border radius

---

## Dark Mode

- [ ] All pages work in dark mode
- [ ] All colors use CSS variables
- [ ] No hardcoded light/dark colors
- [ ] Charts work in dark mode
- [ ] Images work in dark mode
- [ ] All states (loading, empty, error) work in dark mode

---

## Regression Tests

- [ ] Existing non-admin pages still work
- [ ] Existing user flows still work
- [ ] No new console errors on existing pages
- [ ] No new TypeScript errors
- [ ] No performance regression

---

## Final Sign-Off

Before marking Phase 5 complete:

- [ ] All Global Checks pass for all pages
- [ ] All Per-Page Checks pass for all pages
- [ ] All Specific Page Checks pass where applicable
- [ ] All Cross-Page Consistency checks pass
- [ ] Dark Mode works on all pages
- [ ] Regression Tests pass
- [ ] `tsc --noEmit` passes with zero errors
- [ ] Zero console errors on all admin pages
- [ ] All admin pages meet performance standards
- [ ] All admin pages meet accessibility standards
