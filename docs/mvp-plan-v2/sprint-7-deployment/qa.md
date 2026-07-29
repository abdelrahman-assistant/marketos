# Sprint 7 — QA Checklist

## Domain + SSL
- [ ] Domain resolves to production IP
- [ ] www → root redirect works
- [ ] HTTP → HTTPS redirect works
- [ ] SSL certificate valid (not expired, not self-signed)
- [ ] SSL Labs grade ≥ A
- [ ] HSTS header present (max-age ≥ 31536000)

## Supabase Production
- [ ] All migrations have been run on production
- [ ] Auth emails work (password reset, confirmation)
- [ ] Database backups configured (daily, 7-day retention)
- [ ] Rate limiting configured
- [ ] RLS policies verified on production

## Environment Variables
- [ ] All secrets are set in hosting platform (not in code)
- [ ] No .env files committed to git
- [ ] Production and development environments are separate
- [ ] API keys are valid in production

## Core Flows (Test on Production)
- [ ] Registration: new user signs up → email confirmation (if enabled) → workspace created
- [ ] Login: existing user logs in → redirected to workspace
- [ ] Content: create, edit, save, delete
- [ ] AI: generate caption, hashtags, hook, improve
- [ ] Calendar: view month, click event, schedule content
- [ ] Strategy: create, complete wizard
- [ ] Media: upload, view grid, attach to content
- [ ] Team: invite member, accept invite, role-based access
- [ ] Plans: owner creates/edits plans
- [ ] Subscriptions: owner views/manages subscriptions
- [ ] Publishing: connect account, schedule, publish (if Meta approved)
- [ ] Payments: checkout, upgrade, cancel (if Paymob live)

## Error Monitoring
- [ ] Sentry (or equivalent) captures errors
- [ ] Source maps uploaded correctly (errors show readable stack traces)
- [ ] Alert configured (email/Slack on new error)
- [ ] Test: trigger intentional error → verify it appears in Sentry

## Uptime Monitoring
- [ ] `GET /api/health` returns `{ status: "ok" }` with 200
- [ ] External monitor pings health endpoint
- [ ] Alert configured for downtime
- [ ] Cron job health checks configured

## Security Headers
- [ ] Content-Security-Policy: valid, allows necessary resources
- [ ] X-Frame-Options: DENY (or SAMEORIGIN for share pages)
- [ ] X-Content-Type-Options: nosniff
- [ ] Referrer-Policy: strict-origin-when-cross-origin
- [ ] Permissions-Policy: restricts sensitive APIs
- [ ] Security Headers grade ≥ A (securityheaders.com)

## Backups
- [ ] Automated daily backup configured
- [ ] Restore procedure documented
- [ ] Rollback plan documented

## SEO
- [ ] robots.txt accessible and correct
- [ ] sitemap.xml accessible and correct
- [ ] Landing page indexed (check robots meta tag)
- [ ] OG tags working on share page

## Performance (Production)
- [ ] Homepage LCP < 2s (loaded from CDN)
- [ ] All static assets served from CDN (Cache-Control: public, immutable)
- [ ] No render-blocking resources on critical pages
- [ ] Lighthouse score ≥ 80 on all page types

## Email
- [ ] Password reset email sent and received
- [ ] Email confirmation (if enabled) sent and received
- [ ] Team invite email sent and received
- [ ] Emails are not marked as spam

## Launch Readiness
- [ ] All core flows tested and working
- [ ] Monitoring active
- [ ] Backups configured
- [ ] Rollback plan documented
- [ ] Support channel established (email / form)
- [ ] First user onboarding flow tested

## Post-Launch
- [ ] Watch error monitoring for first 24 hours
- [ ] Watch uptime monitoring
- [ ] Respond to first user issues within 4 hours
- [ ] Collect feedback actively
