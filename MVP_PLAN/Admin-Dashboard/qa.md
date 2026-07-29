# Admin Dashboard — QA Checklist

---

## Auth

- [ ] `/owner/*` redirects non-`owner@marketos.com` users to `/`
- [ ] Unauthenticated users are redirected to `/login`
- [ ] `owner@marketos.com` user can access all `/owner/*` pages

## Layout

- [ ] Owner layout is completely separate from workspace dashboard
- [ ] No DashboardShell or workspace sidebar visible on `/owner/*`
- [ ] Content area spans full width minus sidebar
- [ ] Page has proper responsive padding

## Sidebar

- [ ] All 13 nav items are visible
- [ ] Active page is highlighted in sidebar
- [ ] Icons render correctly for each item
- [ ] Theme toggle works (light ↔ dark)
- [ ] Sign out button works (redirects to `/login`)
- [ ] Mobile sidebar opens/closes correctly
- [ ] Mobile overlay click closes sidebar

## Overview

- [ ] 6 stat cards render in responsive grid
- [ ] Each card shows icon, label, and placeholder value
- [ ] Skeleton state renders during load
- [ ] Empty state renders if no data

## All Pages

- [ ] Page title is visible at top
- [ ] Page has a brief description
- [ ] Empty state shows when no placeholder data
- [ ] Table headers are correct and styled
- [ ] Responsive: stacks on mobile, full table on desktop
- [ ] Consistent spacing and typography with design system

## Placeholder Data

- [ ] All placeholder values use `formatNum()` style (K/M suffixes) where applicable
- [ ] Tables have 5 placeholder rows
- [ ] Cards have labeled placeholder values

## Edge Cases

- [ ] Direct URL access to any `/owner/*` page works (not just sidebar navigation)
- [ ] Refreshing a page keeps the user on that page
- [ ] Dark mode works on all pages
- [ ] Long sidebar nav item names don't overflow

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
