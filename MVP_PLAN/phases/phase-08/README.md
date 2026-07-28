# Phase 08 — Monetization Structure

---

## Goal

Users can see their current plan, what features are locked, and signal purchase intent — without building actual payment processing.

## Dependencies

Phase 06 (Product Hardening — product must be stable).

## What We Are Building

### 1. Plans Configuration

- Plans table: Free, Starter (300 EGP/month), Pro (600 EGP/month)
- Each plan defines limits: workspaces, posts/month, AI generations/day, storage, publishing access
- Default: all users start on Free plan

### 2. Plan Limits Enforced in UI

- Workspace creation blocked if Free user already has 1 workspace → "Upgrade for more workspaces"
- AI generation counter — Free users limited to 5 generations/day
- Publishing features show "Upgrade to unlock" overlay
- Plans synced to subscription status per user

### 3. Settings — Plans & Billing Page

- Current plan card: name, limits, usage bars
- "Upgrade" button → shows available plans
- "Notify me when billing is ready" button → stores email + plan intent in leads table
- Pricing comparison table (Free vs Starter vs Pro)

### 4. Leads Table

- Captures purchase intent before payment infrastructure exists
- Fields: email, plan_name, created_at
- Owner can view leads in a simple list

## Data Model

```sql
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, -- 'free', 'starter', 'pro'
  price_egp INTEGER NOT NULL DEFAULT 0,
  workspace_limit INTEGER NOT NULL DEFAULT 1,
  posts_per_month INTEGER NOT NULL DEFAULT 50,
  ai_generations_per_day INTEGER NOT NULL DEFAULT 5,
  storage_mb INTEGER NOT NULL DEFAULT 100,
  has_publishing BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  plan_id UUID NOT NULL REFERENCES public.plans(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'expired')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ
);

CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active plans"
  ON public.plans FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "Users can view own subscription"
  ON public.subscriptions FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Anyone can insert leads"
  ON public.leads FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Owner can view leads"
  ON public.leads FOR SELECT
  USING (auth.uid() IN (SELECT id FROM auth.users WHERE email = 'owner@marketos.com'));
```

## Acceptance Criteria

- [ ] Free users see their current plan and upgrade options in Settings
- [ ] Publishing features show "Upgrade to unlock" overlay
- [ ] Workspace creation shows "Upgrade for more workspaces"
- [ ] AI generation counter limits at 5/day for free users
- [ ] "Notify me" button stores lead with selected plan
- [ ] Pricing comparison table renders correctly
- [ ] Owner can view leads list

## Estimated Time

3 days.
