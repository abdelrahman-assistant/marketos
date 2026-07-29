# Sprint 6 — Implementation Tasks

## Phase A: Data Fetching (Day 1-2)

- [ ] Review existing `src/lib/analytics/` — understand current state (fetcher.ts, types.ts)
- [ ] Define analytics data types:
  - `PlatformMetrics` — reach, engagement, impressions, followers
  - `PostPerformance` — post ID, title, reach, engagement, platform, published_at
  - `MonthlyTrend` — month, reach, engagement, posts_count
  - `TopContent` — sorted by engagement descending
- [ ] Create `src/lib/analytics/service.ts`:
  - `getOverviewMetrics(workspaceId, dateRange)` — aggregate from publish_logs + content
  - `getPlatformBreakdown(workspaceId, dateRange)` — per connected account
  - `getTopContent(workspaceId, dateRange, limit)` — sorted by engagement
  - `getMonthlyTrends(workspaceId, months)` — reach/engagement per month
- [ ] For MVP: track simple metrics (posts published, publish successes/failures by platform)
- [ ] Future: integrate Meta API for reach/engagement when available

## Phase B: Overview Cards (Day 2)

- [ ] Build analytics page `src/app/(dashboard)/insights/page.tsx` (or enhance existing):
  - Total Reach card (placeholder or from publish_logs)
  - Total Engagement card
  - Top Post card (most engaged)
  - Best Platform card (highest engagement rate)
- [ ] Loading state: skeleton cards
- [ ] Empty state: "Publish your first post to see analytics"
- [ ] Date range picker (presets: 7d, 30d, 90d, custom)

## Phase C: Platform Breakdown (Day 3)

- [ ] Platform breakdown section: table or cards per connected platform
  - Platform icon + name
  - Posts published count
  - Success/failure rate
  - Total reach (placeholder)
  - Total engagement (placeholder)
- [ ] Empty state: "Connect a social account to see platform metrics"
- [ ] Only show platforms that have published content

## Phase D: Top Content (Day 3)

- [ ] Top content section: ranked list of posts by engagement
  - Title (truncated), platform icon, published date
  - Engagement count
  - Link to platform post
- [ ] Limit to top 10
- [ ] Empty state: "No published posts yet"

## Phase E: Monthly Trends + Chart (Day 4)

- [ ] Monthly trends section: line chart showing reach and engagement over time
- [ ] Use a lightweight chart library (already in package.json? check @fullcalendar usage)
  - If no chart library exists, implement a simple SVG bar chart (no dependency)
- [ ] X-axis: months, Y-axis: count
- [ ] Two lines/series: reach, engagement
- [ ] Tooltip on hover
- [ ] Responsive: chart resizes with container
- [ ] Empty state: "Not enough data to show trends"

## Phase F: AI Insights (Day 4-5)

- [ ] Create AI insight generation:
  - `generateAnalyticsInsights(workspaceId, metrics)` in `src/lib/ai/analytics.ts`
  - Reads performance data and strategy context
  - Returns: { insight: string, recommendation: string }
  - Example: "Educational posts perform better than promotional. Consider increasing educational content by 30%."
- [ ] Display insights card on analytics page
- [ ] Mock mode: return template insights when AI unavailable
- [ ] Loading/empty/error states for AI section

## Phase G: QA (Day 5)

- [ ] Verify all cards render with correct data after publishing a post
- [ ] Verify empty states before any publishing
- [ ] Verify date range filter updates all sections
- [ ] Test with multiple platforms
- [ ] Mobile: verify analytics page responsive
- [ ] Run `tsc --noEmit` and fix errors
- [ ] Run full QA checklist
