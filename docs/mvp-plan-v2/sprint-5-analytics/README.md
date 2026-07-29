# Sprint 5: Analytics

**Duration:** 5 days
**Original Phase:** Phase 15
**Pillar:** Retain

## Sprint Goal

Users can see how their published content performs across platforms. Analytics shows reach, engagement, top posts, and AI-generated insights to help improve content strategy.

## Why This Sprint Now

Analytics depends on published content (Sprint 3). Without publishing data, there's nothing to analyze. Running this sprint after Publishing ensures there is real data to display.

Analytics closes the feedback loop: create → publish → measure → improve. This makes the product indispensable for data-driven marketers.

## Scope

- Overview cards: total reach, engagement, top post, best platform
- Platform breakdown: metrics per connected account
- Top content: highest-performing posts
- Monthly trends: line/bar chart for reach/engagement over time
- AI insights: generated recommendations based on performance data
- Filter by date range
- **Hardening included**: empty data states, chart loading spinner, AI insight error gracefully handled

No advanced analytics, PDF reports, CSV export, or real-time dashboards.

## Dependencies

- Sprint 3 (Publishing) — published post data
- Phase 4 (Strategy) — AI context for insight generation

## Expected Result

1. Overview cards show current month's performance at a glance
2. Platform breakdown shows metrics per connected account
3. Top content list shows highest-engagement posts
4. Monthly trend charts show reach/engagement over time
5. AI generates at least one actionable insight
6. Date range filter works

## Definition of Done

- [ ] Overview cards display correct metrics from published data
- [ ] Platform breakdown works for multiple connected accounts
- [ ] Top content list shows posts sorted by engagement
- [ ] Monthly trend charts render correctly
- [ ] AI generates coherent, actionable insights
- [ ] Date range filter works
- [ ] All states handled (loading, empty, error)
- [ ] TypeScript compiles clean

## Risks

- **No published data** — analytics page must handle empty state gracefully (before any posts published)
- **Meta API data** — some metrics may require API calls to Meta; implement sync for basic metrics first
- **AI insight quality** — without enough data, AI insights may be generic; set clear expectations
