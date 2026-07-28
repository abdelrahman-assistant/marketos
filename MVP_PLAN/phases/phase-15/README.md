# Phase 15 — Analytics

---

## Goal

Users can see content performance metrics and get AI-generated insights to improve their strategy.

## Dependencies

Phase 09 (Publishing — published post data from Meta API), Phase 04 (Strategy — context for insights).

## What We Are Building

### 1. Overview Cards

- Total reach (sum of all published post reach)
- Total engagement (likes + comments + shares)
- Top post (by engagement)
- Best performing platform

### 2. Platform Breakdown

- Per connected platform: total reach, engagement, post count
- Platform comparison cards

### 3. Top Content

- List of top 10 performing posts by engagement
- Each item: title, platform, reach, engagement, link to post

### 4. Monthly Trends

- Simple bar chart showing reach/engagement over last 12 months
- Month-over-month comparison

### 5. AI Insights

- Generated insights based on analytics data
- Examples: "Educational posts perform 40% better than promotional"
- "Instagram is your best-performing platform"
- "Thursday posts get the most engagement"
- User can regenerate insights with AI button

## Data Model

No new tables. Uses data from:
- `publish_logs` (published posts)
- Meta Graph API insights endpoint (reach, engagement per post)
- Strategy for insight context

Create a cache table optional:
```sql
CREATE TABLE public.analytics_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, month)
);
```

## Acceptance Criteria

- [ ] Overview cards show correct metrics for published posts
- [ ] Platform breakdown shows per-platform performance
- [ ] Top content list shows top 10 posts by engagement
- [ ] Monthly trends chart renders correctly
- [ ] AI generates at least one actionable insight
- [ ] Analytics loads in under 3 seconds

## Estimated Time

7 days.
