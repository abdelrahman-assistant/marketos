# Phase 10 — QA Checklist

---

## Payment Flow

- [ ] "Upgrade" button creates Paymob payment intent
- [ ] User redirected to Paymob checkout page
- [ ] Paymob test card payment succeeds
- [ ] After success, user redirected back to MarketOS
- [ ] Plan upgrades instantly after webhook confirmation
- [ ] Subscription status shows 'active' in settings

## Webhook

- [ ] Paymob webhook received at `/api/payments/webhook`
- [ ] HMAC signature verified
- [ ] Duplicate webhook events don't double-activate
- [ ] Failed payment webhook handled correctly

## Subscription Management

- [ ] Current plan displayed correctly
- [ ] Cancel subscription works
- [ ] Canceled subscription shows expiration date
- [ ] Features remain accessible until period end

## Owner View

- [ ] Owner can see subscriber count
- [ ] Owner can see MRR (estimated)
- [ ] Owner can see transaction history
- [ ] Owner view is owner-only (403 for regular users)

## States

- [ ] Loading: skeleton payment status
- [ ] Processing: "Payment in progress..."
- [ ] Success: "Plan upgraded!" with confetti or toast
- [ ] Failed: "Payment failed" with retry option
- [ ] Canceled: "Subscription will end on [date]"

## Edge Cases

- [ ] User closes Paymob checkout — no side effects
- [ ] Webhook delayed — refresh shows pending state
- [ ] Payment succeeds but webhook fails — manual sync option
- [ ] Downgrade from Pro to Starter — limits adjust at period end

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
