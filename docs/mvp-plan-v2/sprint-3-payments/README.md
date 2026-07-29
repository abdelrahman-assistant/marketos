# Sprint 3: Payments — Paymob

**Duration:** 5 days
**Original Phase:** Phase 10
**Pillar:** Monetize

## Sprint Goal

Users can pay for paid plans via Paymob and instantly unlock premium features. The platform owner can see payment history and revenue.

## Why This Sprint Now

Publishing (Sprint 2) gives users a reason to pay. Payments gives them a way to pay. Without this sprint, the product cannot generate revenue.

## Scope

- Paymob checkout integration (test mode first)
- Payment webhook handler (confirms payment, upgrades plan)
- Plan upgrade flow (instant feature unlock after payment)
- Customer-facing plans comparison page
- Subscription management for customers (upgrade, cancel)
- Owner payment history view
- Current plan display in Settings
- **Hardening included**: webhook idempotency, HMAC verification, payment timeout handling

## Dependencies

- Sprint 1 (Plans/Subscriptions) — plans configured, subscription lifecycle ready
- Sprint 2 (Publishing) — premium feature exists

## Expected Result

1. Customer sees plan pricing with comparison
2. Customer clicks "Upgrade" → Paymob checkout
3. Payment succeeds → plan upgrades instantly → publishing unlocks
4. Customer can cancel subscription
5. Owner sees payment history and revenue

## Definition of Done

- [ ] Paymob checkout renders and accepts test payment
- [ ] Webhook confirms payment, upgrades subscription
- [ ] Customer plan upgrades instantly after payment
- [ ] Customer can cancel subscription
- [ ] Settings page shows current plan and upgrade options
- [ ] Owner payment page shows payment history
- [ ] Expired subscriptions auto-downgrade
- [ ] All states: loading, empty, error
- [ ] Mobile responsive
- [ ] TypeScript compiles clean

## Risks

- **Paymob test vs live** — ensure clear env separation
- **Webhook reliability** — implement idempotency for duplicate webhooks
- **Payment confirmation delay** — handle both sync and async confirmation
- **Currency** — hardcoded to EGP for MVP
