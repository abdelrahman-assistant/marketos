# Sprint 7: Production Deployment & Launch 🚀

**Duration:** 3 days
**Pillar:** All

## Sprint Goal

Take MarketOS from running on a local machine to running on a real domain with real users. This sprint covers infrastructure, security, monitoring, and launch readiness.

## Why This Sprint Now

The MVP is not complete until it's live on the internet. A SaaS product that only runs locally is a prototype. This sprint handles everything needed for the first paying customer to sign up and use the product confidently.

## Scope

THIS IS NOT A CODE SPRINT. This is an infrastructure and operations sprint.

- Cloudflare production setup
- Domain configuration (DNS, SSL, CDN)
- Supabase production project
- Environment variable management
- Cloudinary production setup
- Email provider (SMTP / Resend / SendGrid)
- Error monitoring (Sentry or similar)
- Uptime monitoring (Healthchecks.io or similar)
- Database backup configuration
- Rate limiting
- Security headers (CSP, HSTS, etc.)
- Production readiness checklist
- Launch checklist

## Dependencies

- All Sprints 1-6 complete (product is feature-complete and polished)
- Domain name purchased
- Cloudflare account
- Supabase production account (paid plan)
- Paymob production credentials
- Meta App published (not in development mode)

## Expected Result

1. https://marketos.com (or chosen domain) loads in < 2s
2. SSL certificate valid and auto-renewing
3. CDN serving static assets
4. Email sending works (password reset, invites)
5. Paymob production payments work
6. Meta OAuth production redirect works
7. Error monitoring captures and alerts on crashes
8. Database auto-backs up daily
9. Health check endpoint responds 200
10. Security headers protect against common attacks

## Definition of Done

- [ ] Site is live on production domain with valid SSL
- [ ] All environment variables are set in production
- [ ] Supabase production project is configured and migrated
- [ ] Cloudinary production environment is configured
- [ ] Email sending works in production
- [ ] Paymob live mode credentials active and tested
- [ ] Meta App is published (out of development mode)
- [ ] Error monitoring is capturing events
- [ ] Database backups are configured (automated daily)
- [ ] Health check endpoint accessible
- [ ] Security headers verified
- [ ] First real user can sign up and use the product
- [ ] First real payment can be processed
- [ ] Rollback plan documented

## Risks

- **Domain propagation delay** — DNS changes take 24-48 hours; start early
- **Supabase production readiness** — may need migration from free tier; plan for costs
- **Meta App review** — publishing to Meta requires app review; start this process early (may take days/weeks)
- **Paymob live approval** — may require document verification; start early
- **SSL certificate** — Cloudflare handles this automatically, but verify
- **Rate limiting** — Supabase free tier has strict limits; ensure production plan accommodates expected traffic
