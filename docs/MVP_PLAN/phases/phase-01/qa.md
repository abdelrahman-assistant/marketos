# Phase 01 — QA Checklist

---

## Authentication

- [ ] Register with valid email + password → success, redirected to workspace creation
- [ ] Register with existing email → error message shown
- [ ] Register with weak password → error message shown (minimum requirements)
- [ ] Login with correct credentials → success, redirected to workspace
- [ ] Login with wrong password → error message shown
- [ ] Login with unregistered email → error message shown
- [ ] Forgot password → email sent (check Supabase logs)
- [ ] Reset password link → opens update password page
- [ ] Update password → success, can login with new password
- [ ] Logged-out user accessing / → redirected to /login
- [ ] Logged-in user accessing /login → redirected to workspace

## Workspace

- [ ] Create workspace with valid name → success, redirected to Content
- [ ] Create workspace with empty name → validation error
- [ ] Create workspace with very long name (100+ chars) → truncated or validated
- [ ] After creating workspace, sidebar shows workspace name

## Navigation

- [ ] Sidebar renders on all pages
- [ ] Clicking each sidebar item navigates to the correct page
- [ ] Active page is highlighted in sidebar
- [ ] Workspace name is visible in sidebar

## Theme

- [ ] Default theme is light
- [ ] Toggle switches to dark mode
- [ ] Dark mode persists after page reload
- [ ] All components render correctly in both themes
- [ ] Colors match design system spec in both themes

## Design System

- [ ] Card component renders with correct radius (20px), shadow, background
- [ ] Button variants (primary, secondary, ghost, danger) render correctly
- [ ] Input renders with correct height (48px), radius (14px), focus ring
- [ ] Skeleton renders as placeholder
- [ ] EmptyState renders with icon, title, description, button
- [ ] Toast appears on action, auto-dismisses, can be dismissed manually

## Error States

- [ ] Network error during login → toast with retry option
- [ ] Network error during registration → toast with retry option
- [ ] Network error during workspace creation → toast with retry option
- [ ] Error boundary catches React rendering errors → fallback UI shown

## Mobile

- [ ] Login page renders correctly at 375px width
- [ ] Register page renders correctly at 375px width
- [ ] Workspace creation renders correctly at 375px width
- [ ] Content page renders correctly at 375px width
- [ ] Sidebar is hidden or collapsed on mobile
- [ ] No horizontal scroll on any page at 375px

## Keyboard

- [ ] Tab order is logical on login page
- [ ] Enter submits login form
- [ ] Tab order is logical on register page
- [ ] Enter submits register form
- [ ] Tab order is logical on workspace creation page
- [ ] Enter submits workspace creation
- [ ] Escape closes any open modals/dialogs

## Console

- [ ] No console errors on any page
- [ ] No TypeScript errors (strict mode)
- [ ] No ESLint warnings

## Performance

- [ ] Login page loads in under 2 seconds (LCP)
- [ ] Content page loads in under 2 seconds (LCP)
- [ ] No unnecessary re-renders (check React DevTools)

## Edge Cases

- [ ] Rapid double-click on register → only one account created
- [ ] Rapid double-click on create workspace → only one workspace created
- [ ] Browser back/forward navigation works correctly
- [ ] Page refresh on any page maintains auth state
- [ ] Tab away and return — session still active
