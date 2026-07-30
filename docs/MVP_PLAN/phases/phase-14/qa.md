# Phase 14 — QA Checklist

---

## Branded Share Page

- [ ] Public calendar shows workspace name
- [ ] Workspace logo displays (if set in strategy)
- [ ] Brand colors apply to public page
- [ ] Page looks professional (not generic)
- [ ] Mobile responsive on public page

## SEO

- [ ] Page title includes workspace name
- [ ] Meta description is present
- [ ] Open Graph title renders correctly
- [ ] Open Graph description renders
- [ ] Open Graph image renders (or fallback)
- [ ] Twitter card meta tags present

## Signup CTA

- [ ] "Create your own workspace" button visible
- [ ] CTA links to /register
- [ ] Footer "Powered by MarketOS" present
- [ ] CTA works on mobile

## Referral Tracking

- [ ] `?ref=` parameter captured on registration
- [ ] Referral record created on signup
- [ ] Workspace settings shows referral count
- [ ] Owner view shows all referrals

## Edge Cases

- [ ] Workspace with no strategy — falls back gracefully
- [ ] Deleted workspace share link — shows "not found"
- [ ] Very long workspace name — truncates on public page
- [ ] Multiple referrals from same workspace — all tracked

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
