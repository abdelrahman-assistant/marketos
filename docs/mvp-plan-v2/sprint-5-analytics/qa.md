# Sprint 6 — QA Checklist

## Overview Cards
- [ ] Total Reach card shows count (or "—" if no data)
- [ ] Total Engagement card shows count
- [ ] Top Post card shows best-performing post title
- [ ] Best Platform card shows platform with highest engagement
- [ ] Cards update when date range changes
- [ ] Loading state: skeleton cards (4)
- [ ] Empty state: "Publish your first post to see analytics"

## Platform Breakdown
- [ ] Each connected platform shows a row/card
- [ ] Platform icon displayed
- [ ] Posts published count shown
- [ ] Success/failure rate shown
- [ ] Reach displayed (or "—")
- [ ] Engagement displayed (or "—")
- [ ] Ordered by engagement descending
- [ ] Empty state: "Connect a social account to see platform metrics"

## Top Content
- [ ] Shows top 10 posts by engagement
- [ ] Each post shows: title (truncated), platform icon, engagement count, published date
- [ ] Clickable link to platform post
- [ ] Empty state: "No published posts yet"

## Monthly Trends
- [ ] Chart renders with reach and engagement lines/bars
- [ ] X-axis shows months
- [ ] Y-axis shows counts
- [ ] Tooltip appears on hover
- [ ] Chart resizes with window
- [ ] Empty state: "Not enough data to show trends"
- [ ] Minimum 2 months of data to show trend (or show whatever exists)

## AI Insights
- [ ] Insight card appears on analytics page
- [ ] Insight is coherent and relevant to the data
- [ ] Recommendation is actionable
- [ ] Mock mode returns reasonable template insight
- [ ] Loading state: skeleton insight card
- [ ] Error state: "AI insights temporarily unavailable" (non-blocking)
- [ ] Empty data: "Publish more posts to receive AI insights"

## Date Range Filter
- [ ] Presets work: 7d, 30d, 90d
- [ ] Custom date range works
- [ ] All sections update when date range changes
- [ ] Loading state shows during filter change
- [ ] Future dates ignored (can't select beyond today)

## Permissions
- [ ] User sees only their workspace's analytics
- [ ] Owner sees workspace selection or all data (defer to owner analytics page)

## Mobile
- [ ] Overview cards wrap to 2 columns on mobile
- [ ] Platform breakdown responsive
- [ ] Chart resizes to mobile width
- [ ] No horizontal scroll
- [ ] Date range picker usable on touch

## TypeScript
- [ ] `tsc --noEmit` exits with code 0

## Performance
- [ ] Analytics page loads in < 3 seconds (cold)
- [ ] Chart renders without jank
- [ ] No unnecessary re-renders when switching date ranges
