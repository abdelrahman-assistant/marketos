# Phase 10 — Task Breakdown

---

## Task 10.1: Paymob Account Setup

- Register for Paymob merchant account
- Get API key, HMAC secret, integration ID
- Configure webhook URL in Paymob dashboard
- Store credentials in environment variables

## Task 10.2: Paymob Checkout API

- Create `lib/payments/paymob.ts`:
  - `createPaymentIntent(plan, userId)` — calls Paymob API to create payment
  - Returns checkout URL for redirect
- API route: `/api/payments/create` — creates payment intent, returns checkout URL
- Frontend: "Subscribe" button → calls API → redirects to Paymob checkout

## Task 10.3: Webhook Handler

- API route: `/api/payments/webhook` (POST)
- Verify HMAC signature from Paymob
- On `transaction.approved`: find pending subscription, activate it
- On `transaction.failed`: log failure
- Update subscription status and plan_id

## Task 10.4: Subscription Management UI

- Settings → Plans & Billing shows:
  - Current plan with payment status
  - If paid: "Cancel subscription" button
  - Payment history (basic list)
- Cancel flow: confirmation dialog → set to `canceled`, expires at period end
- Handle edge: payment pending but not confirmed yet

## Task 10.5: Owner Billing View

- Owner-only page: `/owner/billing`
- Shows: active subscribers count, MRR (EGP), list of recent transactions
- Simple table: user email, plan, amount, date, status

## Task 10.6: Error & Edge Case Handling

- Payment fails → toast with message, retry option
- Webhook timeout → idempotency check (prevent double activation)
- HMAC mismatch → reject with 401
- User closes checkout page → no change, subscription stays as is

## Task 10.7: QA

- Run QA checklist
- Test with Paymob test card
- Verify end-to-end: click upgrade → Paymob → success → plan unlocks
- Verify zero console/TS/ESLint errors
