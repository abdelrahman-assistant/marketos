# Sprint 4 — QA Checklist

## Customer Plans Page
- [ ] Free user sees current plan (Free) with feature list
- [ ] Free user sees upgrade options (Starter, Pro) with pricing
- [ ] Paid user sees current plan with "Current" badge
- [ ] Plans comparison table shows all features across all plans
- [ ] Feature limits shown (workspace count, AI generations, posts, storage)
- [ ] Publishing shown as "Available" on paid plans, "Upgrade" on Free
- [ ] Loading state: skeleton comparison table
- [ ] Error state: retry button

## Checkout Flow
- [ ] "Upgrade" button creates Paymob payment intent
- [ ] User redirected to Paymob checkout page
- [ ] Successful payment: redirect back to MarketOS
- [ ] Payment success page shows confirmation message
- [ ] Subscription upgraded immediately after payment
- [ ] Publishing unlocks after successful payment
- [ ] Failed payment: shows error message with retry option
- [ ] User can retry payment with different card
- [ ] Loading state during payment verification
- [ ] Iframe/redirect works on mobile

## Webhook
- [ ] Paymob webhook received at `/api/payments/paymob-webhook`
- [ ] HMAC signature verified before processing
- [ ] `transaction.updated` with success: subscription upgraded
- [ ] `transaction.updated` with failure: subscription not changed
- [ ] Idempotency: duplicate webhook does not upgrade twice
- [ ] Unknown event type: logged, not processed
- [ ] Subscription_event 'payment_received' created
- [ ] Payment record stored

## Cancel/Reactivate
- [ ] Cancel button visible for paid users
- [ ] Confirm dialog explains downgrade at period end
- [ ] Cancel sets status to 'canceled', sets canceled_at
- [ ] Expires_at calculated with grace period from system_settings
- [ ] Canceled subscription shows in Settings as "Canceled — expires [date]"
- [ ] Reactivate button visible for canceled subscriptions
- [ ] Reactivate restores to 'active', clears canceled_at
- [ ] Reactivate creates 'reactivated' audit event

## Expiration
- [ ] Cron endpoint processes expired subscriptions
- [ ] Expired subscription downgrades to Free plan
- [ ] Expired subscription creates 'expired' audit event
- [ ] Within grace period: status = 'expired', not yet downgraded
- [ ] After grace period: plan changed to Free

## Owner Payment View
- [ ] Payments table renders with data
- [ ] Shows customer, plan, amount, date, status columns
- [ ] MRR and total revenue stats correct
- [ ] Filter by date range works
- [ ] Loading state: skeleton
- [ ] Empty state: "No payments received yet"

## Settings Page
- [ ] Shows current plan name and price
- [ ] Shows feature usage bars (workspaces used, AI used, posts used)
- [ ] Shows upgrade button for Free users
- [ ] Shows cancel button for paid users
- [ ] Shows current plan status (Active / Trial / Canceled / Expired)

## Feature Gating
- [ ] Free plan: publishing locked, AI limited, 1 workspace
- [ ] Starter: publishing unlocked, more AI, 3 workspaces
- [ ] Pro: all features, highest limits
- [ ] Limits enforced at workspace level (FeatureService)
- [ ] Upgrade instantly unlocks features (no delay)

## Security
- [ ] Paymob HMAC secret is not exposed to client
- [ ] Webhook endpoint validates signature before processing
- [ ] Payment intents are created server-side, not from client
- [ ] Subscription mutations check ownership/permissions

## TypeScript
- [ ] `tsc --noEmit` exits with code 0

## Mobile
- [ ] Plans comparison page responsive
- [ ] Paymob checkout works on mobile
- [ ] Settings page responsive
