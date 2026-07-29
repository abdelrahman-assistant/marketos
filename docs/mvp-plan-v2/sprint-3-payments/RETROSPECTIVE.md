# Sprint 3 — Payments (Paymob) Retrospective

## What went well
- Paymob integration was already mostly in place (createPaymentIntent, webhook, auth tokens)
- Settings page already had full plan comparison, usage bars, and upgrade flow
- Existing webhook had HMAC verification working
- TypeScript compiles cleanly end-to-end

## Problems
- Webhook had no idempotency — duplicate webhooks would re-process transactions
- Webhook didn't log subscription_events for payment_received/payment_failed
- No auto-downgrade cron for expired subscriptions
- No reactivate subscription flow for canceled users
- No standalone /plans page (only inline in settings)
- Owner payments page was a basic table with no revenue stats
- paymob config was only from .env, no system_settings fallback

## Bugs Found
- Webhook didn't check if subscription was already active before re-processing (dup payment) (fixed)
- No subscription_events created on payment webhook (fixed)
- getPublishableContent only looked 24h back (fixed in Sprint 2 review)
- Paymob plans used hardcoded price mapping in paymob.ts (still exists — pending system_settings)

## Lessons Learned
- Webhook idempotency is critical for payment processing — always check current status before applying
- State machine transitions (pending→active, active→canceled, expired→downgrade) should be tracked with events for auditability
- Payment features span multiple surfaces (settings, plans page, owner dashboard, cron) — need to think about the full lifecycle upfront
- Reactivation is important UX for canceled users — don't force them to re-enter payment info if they change their mind within the billing period

## Improvements for Next Sprint
- Move Paymob API keys to system_settings table for runtime configuration
- Add proper PaymentRecord table instead of relying on subscription metadata
- Implement webhook retry/backoff for Paymob delivery failures
