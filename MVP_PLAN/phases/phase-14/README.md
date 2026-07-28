# Phase 14 — Acquisition Loop

---

## Goal

Shared calendar links become a marketing channel — showing brand identity and driving new signups.

## Dependencies

Phase 07 (Share calendar — public read-only links).

## What We Are Building

### 1. Branded Share Page

- Public calendar shows workspace name and logo (from Strategy)
- Brand colors applied to the shared page
- Professional layout vs. generic "Powered by MarketOS"

### 2. SEO Meta Tags

- Open Graph tags: title, description, image for shared calendar URLs
- Proper `<title>` and `<meta name="description">` tags
- Social preview looks good when shared on Facebook, Twitter, WhatsApp

### 3. Signup CTA

- "Create your own marketing workspace" button in footer
- "Start for free" CTA in header
- Links directly to registration page with optional referral tracking

### 4. Referral Tracking (Basic)

- Optional `?ref=` query parameter on signup URLs
- Track which workspace the referral came from
- View referral stats in settings

## Data Model

```sql
ALTER TABLE public.shared_links
  ADD COLUMN title TEXT DEFAULT '',
  ADD COLUMN description TEXT DEFAULT '',
  ADD COLUMN og_image_url TEXT DEFAULT '';

CREATE TABLE public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  referred_email TEXT,
  signup_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## Acceptance Criteria

- [ ] Shared calendar shows workspace brand name and logo
- [ ] Open Graph preview works (link sharing looks good on social media)
- [ ] "Create your own workspace" CTA links to registration
- [ ] Referral tracking captures source workspace
- [ ] Brand colors apply to public page

## Estimated Time

5 days.
