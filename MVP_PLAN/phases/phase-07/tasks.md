# Phase 07 — Task Breakdown

---

## Task 7.1: Dashboard Page

- Fetch: today's scheduled content, content counts by status, last 5 updated items
- Stats cards: total content, scheduled today, published this week, draft count
- Recent activity list: title, status, edited time, platform icon
- Quick actions: "New post", "View calendar", "Complete strategy"
- Empty state for new workspace: "Welcome to MarketOS" + getting-started checklist
- Responsive layout: stats in 2×2 grid on desktop, 1-column on mobile

## Task 7.2: Shared Links Table Migration

- Run shared_links SQL from README.md
- Create server actions: `createShareLink(workspaceId)`, `getShareLink(slug)`, `toggleShareLink(id, isActive)`

## Task 7.3: Share Calendar Button

- "Share" button on calendar page header
- Opens modal with: generated URL, copy button, toggle active/inactive
- If no link exists, generate on first click

## Task 7.4: Public Calendar Page

- Route: `/share/[slug]`
- No auth check — fetches workspace content via the slug
- Renders calendar in read-only mode (no edit or publish buttons)
- Shows workspace name as header
- "Powered by MarketOS" footer with link to registration page

## Task 7.5: User Recruitment & Feedback

- Prepare onboarding flow (welcome email or in-app guidance)
- Recruit 10 beta users from network
- Schedule 15-min calls with each user after Day 3 and Day 7
- Track: did they return after Day 1, Day 3, Day 7?
- Document every issue they encounter

## Task 7.6: Fix User-Reported Issues

- Fix all critical and major issues reported by beta users
- Prioritize: confusion (UX fix) > crash (code fix) > missing feature (defer)
- After fixes, re-run QA checklist for affected pages

## Task 7.7: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
