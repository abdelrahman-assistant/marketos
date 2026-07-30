# Phase 11 — QA Checklist

---

## Campaign CRUD

- [ ] Create campaign with all fields — appears in list
- [ ] Edit campaign name, goal, dates — saves correctly
- [ ] Soft-delete campaign — disappears from list
- [ ] Deleted campaign does not affect assigned content
- [ ] Validation: name required, end_date >= start_date

## Content Assignment

- [ ] Content editor shows campaign dropdown
- [ ] Selecting a campaign saves campaign_id
- [ ] Selecting "No campaign" clears campaign_id
- [ ] Content list shows campaign badge
- [ ] Content list filterable by campaign

## Planning View

- [ ] Campaigns shown as timeline bars on monthly view
- [ ] Post count displays on each campaign bar
- [ ] Click campaign bar shows assigned posts
- [ ] "New post for campaign" pre-selects campaign

## States

- [ ] Loading: skeleton campaign list
- [ ] Empty: "No campaigns yet" with create CTA
- [ ] Error: "Could not load campaigns" with retry
- [ ] Campaign with 0 posts — shows "0 posts"
- [ ] Campaign with 20+ posts — count shows correctly

## Edge Cases

- [ ] Campaign with same name — allowed (no unique constraint)
- [ ] Content with old text campaign — preserved during migration
- [ ] Campaign spanning multiple months — shows on all relevant months
- [ ] Very long campaign name — truncates in cards

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
