# Phase 07 — QA Checklist

---

## Dashboard

- [ ] Stats cards show correct counts
- [ ] Recent activity shows last 5 edited items
- [ ] Quick action buttons navigate correctly
- [ ] Empty state shows for new workspace
- [ ] Dashboard loads in under 2 seconds

## Share Calendar

- [ ] "Share" button exists on calendar page
- [ ] Clicking generates a unique URL
- [ ] Copy to clipboard works
- [ ] Toggle active/inactive works
- [ ] Disabling link returns 404 or "not found" on public page

## Public Calendar

- [ ] Public page loads without auth
- [ ] Shows workspace name
- [ ] Shows scheduled content on correct dates
- [ ] No edit/publish actions available
- [ ] "Powered by MarketOS" footer visible
- [ ] CTA links to registration
- [ ] Public page handles empty calendar gracefully

## Edge Cases

- [ ] Share link with deleted workspace — shows "not found"
- [ ] Rapid share toggle — no duplicate links created
- [ ] Very long workspace name on public page — truncates
- [ ] Public page on mobile — responsive
- [ ] Disabled link — old URL returns appropriate message

## Console

- [ ] No console errors on dashboard
- [ ] No console errors on public calendar
- [ ] No TypeScript errors
- [ ] No ESLint warnings
