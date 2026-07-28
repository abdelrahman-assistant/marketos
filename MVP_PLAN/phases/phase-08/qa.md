# Phase 08 — QA Checklist

---

## Plans & Subscriptions

- [ ] Plans are seeded (Free, Starter, Pro)
- [ ] New users default to Free plan
- [ ] Settings shows current plan name and limits
- [ ] Usage bars show correct percentages

## Plan Limits

- [ ] Free user blocked from creating 2nd workspace — upgrade message shown
- [ ] Free user blocked from AI after 5 generations — upgrade message shown
- [ ] Free user sees "Upgrade to unlock" on publishing features
- [ ] Paying user (Starter) can create 3 workspaces
- [ ] Paying user (Pro) can create 10 workspaces

## Upgrade Flow

- [ ] Pricing comparison table renders 3 columns
- [ ] "Notify me" button appears on Starter and Pro plans
- [ ] Clicking stores lead in database
- [ ] Confirmation toast shown after signup
- [ ] Already-signed email shows "You're on the list" message

## States

- [ ] Loading: skeleton plan cards while fetching
- [ ] Error: "Could not load plan info" with retry
- [ ] Free: shows full upgrade CTA
- [ ] Paid: shows current plan, downgrade option (text only)

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
