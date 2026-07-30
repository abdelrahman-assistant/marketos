# Phase 07 — First Users + Dashboard + Share

---

## Goal

Recruit 10 beta users, give them a dashboard showing daily activity, and let them share a public read-only calendar link.

## Dependencies

Phase 06 (Product Hardening — product must be stable before users see it).

## What We Are Building

### 1. Dashboard

- Today's scheduled content (if any)
- Quick stats: total content, scheduled, published, drafts
- Recent activity (last 5 edited content items)
- Quick action buttons: "New post", "View calendar", "Complete strategy"
- Empty state: welcome message with getting-started checklist

### 2. Share Calendar

- "Share" button on calendar page
- Generates a unique public URL with slug
- Public page shows calendar in read-only mode with "Powered by MarketOS" footer
- Disable share link toggle
- Copy-to-clipboard button

### 3. Public Calendar Page

- No auth required
- Shows workspace name + calendar with scheduled content
- Read-only: no edit/publish actions
- "Powered by MarketOS" branding
- CTA: "Create your own marketing workspace"

### 4. User Feedback Loop

- Recruit 10 beta users (freelancers, social media managers)
- Watch them use the product
- Fix every friction point they encounter
- Track Day-1, Day-3, Day-7 retention
- Talk to anyone who churns

## Data Model

```sql
CREATE TABLE public.shared_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shared_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage shared links in owned workspaces"
  ON public.shared_links FOR ALL
  USING (
    workspace_id IN (SELECT id FROM public.workspaces WHERE owner_id = auth.uid())
  );

CREATE POLICY "Anyone can read active shared links"
  ON public.shared_links FOR SELECT
  USING (is_active = TRUE);
```

## Acceptance Criteria

- [ ] Dashboard shows useful information (stats, today's posts, recent activity)
- [ ] Dashboard shows helpful empty state for new users
- [ ] Share calendar generates a unique URL
- [ ] Public calendar renders correctly without auth
- [ ] Public calendar is read-only (no edit actions)
- [ ] Share link can be disabled
- [ ] Copy-to-clipboard works
- [ ] 10 beta users recruited
- [ ] Retention tracked
- [ ] All user-reported issues are fixed or documented

## Estimated Time

7 days (overlapping with user feedback fixes).
