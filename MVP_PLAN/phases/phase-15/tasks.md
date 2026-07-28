# Phase 15 — Task Breakdown

---

## Task 15.1: Analytics Data Fetching

- Create `lib/analytics/fetcher.ts`:
  - `getOverview(workspaceId, month)` — aggregate reach/engagement from Meta insights
  - `getPlatformBreakdown(workspaceId, month)` — per-platform metrics
  - `getTopContent(workspaceId, limit)` — top posts by engagement
  - `getMonthlyTrends(workspaceId, months)` — 12-month trend data
- Integrate with Meta Graph API insights endpoint per connected account
- Cache results in `analytics_cache` table to reduce API calls

## Task 15.2: Analytics API Routes

- `/api/analytics/overview` — returns overview data
- `/api/analytics/breakdown` — returns platform breakdown
- `/api/analytics/top-content` — returns top posts
- `/api/analytics/trends` — returns monthly trends
- All routes require auth and workspace_id param

## Task 15.3: Overview Cards Component

- 4 stat cards in a 2×2 grid
- Total Reach, Total Engagement, Top Post name, Best Platform name
- Loading: skeleton cards
- Empty: "Publish your first post to see analytics"

## Task 15.4: Platform Breakdown

- Card per connected platform that has published content
- Shows: platform icon, reach, engagement, post count
- Comparison: highlight best-performing platform

## Task 15.5: Top Content List

- Table/list of top 10 posts by engagement
- Columns: title, platform, reach, engagement, link to post (opens in new tab)
- Loading: skeleton rows

## Task 15.6: Monthly Trends Chart

- Bar chart using a lightweight library (or simple CSS bars if avoiding dependencies)
- 12 bars showing reach and engagement per month
- Month-over-month change indicator (↑ / ↓)
- Toggle between reach and engagement

## Task 15.7: AI Insights

- Server action: `generateAnalyticsInsights(workspaceId, analyticsData)`
- Calls AI with analytics data + strategy context
- Returns 2-3 insights as text
- Displayed as insight cards with lightbulb icon
- "Regenerate" button to get fresh insights
- Loading skeleton while generating

## Task 15.8: Analytics Page

- `/insights` page with all components composed
- Date range picker (presets: This Month, Last Month, Last 3 Months, All Time)
- Responsive: stacks vertically on mobile

## Task 15.9: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
