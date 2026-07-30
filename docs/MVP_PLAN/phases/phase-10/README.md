# Phase 10 — Payments (Paymob)

---

## Goal

Users can pay for Starter or Pro plans using Paymob and instantly unlock premium features — generating first revenue.

## Dependencies

Phase 08 (Monetization — plans, subscriptions, leads), Phase 09 (Publishing — the key paid feature).

## What We Are Building

### 1. Paymob Checkout Integration

- "Upgrade to Starter" / "Upgrade to Pro" button initiates Paymob payment
- Creates payment intent via Paymob API
- Redirects to Paymob hosted checkout page
- On success: redirects back to MarketOS with confirmation

### 2. Webhook Handler

- Paymob sends transaction status updates to `/api/payments/webhook`
- On `success`: upgrade user's subscription, create subscription record
- On `failed`: log failure, notify user
- Verify HMAC signature for security

### 3. Subscription Management

- On successful payment: create `subscriptions` record
- Update user's plan limits immediately
- Settings page shows subscription status and expiry
- Cancel/downgrade flow:
  - Cancel: set subscription to `canceled`, keep plan until period end
  - Downgrade: schedule downgrade at period end

### 4. Owner Billing View

- Basic view: subscriber count, revenue (EGP), payment status per user
- List of recent transactions

## Data Model

No new tables. Uses `subscriptions` from Phase 08.

Add columns if needed:
```sql
ALTER TABLE public.subscriptions
  ADD COLUMN payment_provider TEXT DEFAULT 'paymob',
  ADD COLUMN payment_id TEXT,
  ADD COLUMN amount_egp INTEGER;
```

## Acceptance Criteria

- [ ] Paymob checkout completes successfully with test card
- [ ] Webhook confirms payment and HMAC verified
- [ ] User plan upgrades instantly after payment confirmation
- [ ] Subscription shows active in Settings
- [ ] Downgrade/cancel works without data loss
- [ ] Owner can see subscriber count and revenue
- [ ] All states (loading, success, failed, pending) are handled

## Estimated Time

5 days.
