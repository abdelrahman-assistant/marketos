# Sprint 4 — Implementation Tasks

## Phase A: Paymob Integration (Day 1-2)

- [ ] Review existing `src/lib/payments/paymob.ts` — understand current state
- [ ] Create `src/lib/payments/types.ts` — payment types (PaymentRequest, PaymentResponse, WebhookPayload, etc.)
- [ ] Create payment service functions:
  - `createPaymentIntent(planId, userId)` — creates Paymob payment order
  - `getPaymentStatus(paymentId)` — check payment status from Paymob
  - `handleWebhook(payload)` — process incoming webhook from Paymob
- [ ] Configuration: API keys, integration IDs, HMAC secret from `system_settings` or `.env`
- [ ] Ensure test mode / live mode is configuration-driven

## Phase B: Customer Plans Page (Day 2-3)

- [ ] Create or update `src/app/(dashboard)/settings/page.tsx`:
  - Current plan card: plan name, features list, usage indicators
  - Upgrade CTA for Free users
  - Cancel subscription button for paid users
- [ ] Create `src/app/(dashboard)/plans/page.tsx`:
  - Plans comparison: Free / Starter / Pro feature comparison table
  - "Upgrade" button per paid plan
  - Feature highlights (publishing, AI limits, workspace limits, storage)
  - Current plan marked as "Current"
- [ ] All states: loading (skeleton), empty (redirect to settings), error (retry)

## Phase C: Checkout Flow (Day 3)

- [ ] "Upgrade" button → initiates Paymob checkout:
  - Creates payment intent in Paymob
  - Redirects to Paymob checkout page
  - On return: verify payment status
- [ ] Handle Paymob callback URL:
  - If payment successful: upgrade subscription, show success message
  - If payment failed: show error message with retry option
- [ ] Loading state during payment verification
- [ ] Error state: payment verification timeout with instructions

## Phase D: Webhook Handler (Day 3-4)

- [ ] Create `src/app/api/payments/paymob-webhook/route.ts`:
  - POST handler for Paymob webhook
  - HMAC signature verification
  - Process `transaction.updated` events
  - On successful payment: update subscription plan_id, status, set trial ended
  - Create subscription_event entry for 'payment_received'
  - Create payment record
- [ ] Idempotency: check if transaction already processed before applying
- [ ] Graceful handling of unknown/ignored event types

## Phase E: Subscription Lifecycle (Day 4)

- [ ] Cancel subscription flow (customer-facing):
  - "Cancel subscription" button in Settings
  - Confirm dialog: "Your plan will remain active until [expires_at]. After that, you'll be downgraded to Free."
  - Sets status to 'canceled', sets canceled_at, calculates expires_at + grace period
- [ ] Reactivate flow: "Reactivate" button for canceled subscriptions
- [ ] Expiration handling:
  - Create a cron endpoint `src/app/api/cron/check-expired/route.ts`
  - Finds subscriptions where expires_at < now and status = 'active' or 'trial'
  - If grace_period_ends_at < now: downgrade to Free plan
  - If within grace period: set status to 'expired' (warning state)
- [ ] Downgrade creates subscription_event 'downgraded' or 'expired'

## Phase F: Owner Payment View (Day 4-5)

- [ ] Enhance `src/app/owner/payments/page.tsx`:
  - Payments table: customer, plan, amount, method, date, status
  - Revenue stats: MRR, total revenue, active subscribers
  - Filter by date range, status, plan
  - Link payment to subscription

## Phase G: Testing + QA (Day 5)

- [ ] Test Paymob checkout with test card (success scenario)
- [ ] Test Paymob checkout with test card (failure scenario — insufficient funds)
- [ ] Test webhook with test payload
- [ ] Test cancel subscription → downgrade at period end
- [ ] Test expired subscription → auto-downgrade
- [ ] Test reactivate subscription
- [ ] Test Free user: sees upgrade page, cannot publish
- [ ] Test Starter user: can publish, sees correct limits
- [ ] Mobile: verify plans comparison page responsive
- [ ] Run `tsc --noEmit` and fix errors
- [ ] Run full QA checklist
