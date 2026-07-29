# Sprint 7 — Implementation Tasks

## Phase A: Pre-Flight Checks (Day 1 — Start BEFORE Sprint 7)

These tasks can run in parallel with earlier sprints to avoid blocking deployment:

- [ ] Purchase domain (e.g., marketos.com)
- [ ] Create Cloudflare account and add domain
- [ ] Set up Supabase production project (paid plan)
- [ ] Submit Meta App for review (publishing permission)
- [ ] Apply for Paymob live mode credentials
- [ ] Set up Cloudinary production environment
- [ ] Choose and sign up for error monitoring (Sentry)
- [ ] Choose email provider (Resend / SendGrid)

## Phase B: Cloudflare + Domain (Day 1)

- [ ] Configure DNS records in Cloudflare:
  - A record for root domain → Cloudflare proxy IP
  - CNAME for www → root domain
- [ ] Enable Cloudflare proxy (orange cloud) for SSL + CDN
- [ ] Configure SSL/TLS setting (Full or Full Strict)
- [ ] Enable HSTS (Strict-Transport-Security header)
- [ ] Configure caching rules (static assets: 1 year, pages: 0)
- [ ] Set up Page Rules for redirects (www → root, HTTP → HTTPS)
- [ ] Verify SSL certificate is active and auto-renewing

## Phase C: Supabase Production (Day 1)

- [ ] Create Supabase production project
- [ ] Run all migrations on production
- [ ] Configure auth settings:
  - Site URL → production domain
  - Redirect URLs → production domain
  - Enable email confirmations (or disable for MVP — document decision)
  - Configure SMTP settings for auth emails
- [ ] Set up database backups (daily, at least 7-day retention)
- [ ] Configure RLS policies (verify they work with production data)
- [ ] Set up rate limiting (Supabase project settings)

## Phase D: Environment + Secrets (Day 1-2)

- [ ] Create `.env.production` template with all required variables:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `SUPABASE_SERVICE_KEY`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`
  - `PAYMOB_API_KEY`
  - `PAYMOB_HMAC_SECRET`
  - `PAYMOB_INTEGRATION_ID` (for each plan)
  - `META_APP_ID`
  - `META_APP_SECRET`
  - `NEXT_PUBLIC_META_REDIRECT_URI`
  - `SENTRY_DSN` (if using Sentry)
  - `RESEND_API_KEY` (or SendGrid)
  - `CRON_SECRET` (for cron endpoints)
- [ ] Set all variables in hosting platform (Cloudflare Pages / Vercel)
- [ ] Never commit secrets to git — verify .gitignore excludes .env files

## Phase E: Hosting + Build (Day 2)

- [ ] Deploy to Vercel or Cloudflare Pages:
  - Connect git repository
  - Configure build command: `npm run build`
  - Configure output directory: `.next`
  - Set environment variables
  - Custom domain → production domain
- [ ] Run production build locally first: `npm run build`
  - Fix any build errors
  - Verify no TypeScript errors
  - Verify bundle size is reasonable
- [ ] Deploy to production (first deployment)
- [ ] Test all core flows on production:
  - ✅ Registration
  - ✅ Login / Logout
  - ✅ Password reset
  - ✅ Workspace creation
  - ✅ Content CRUD
  - ✅ AI generation
  - ✅ Calendar
  - ✅ Strategy
  - ✅ Media upload
  - ✅ Team invites
  - ✅ Owner admin pages
  - ✅ Publishing (if Meta App approved)
  - ✅ Payment (if Paymob live approved)

## Phase F: Monitoring + Error Tracking (Day 2)

- [ ] Set up error monitoring (Sentry):
  - Install `@sentry/nextjs`
  - Configure DSN
  - Set up source maps upload
  - Test with intentional error
  - Configure alert (email/Slack on new error)
- [ ] Set up uptime monitoring (Healthchecks.io or similar):
  - Create health check endpoint: `GET /api/health` → returns `{ status: "ok", timestamp }`
  - Configure monitor to ping every 5 minutes
  - Alert on 2 consecutive failures
- [ ] Set up cron job monitoring:
  - Publishing queue processor
  - Expired subscription checker
  - Each cron endpoint has a unique health check URL

## Phase G: Security (Day 2-3)

- [ ] Verify CSP (Content-Security-Policy) headers:
  - Allow scripts from own domain only
  - Allow Cloudinary for images
  - Allow Paymob for iframe checkout
  - Allow Meta for OAuth redirect
  - Block inline scripts (use nonce)
- [ ] Verify HSTS header (max-age ≥ 1 year for production)
- [ ] Verify X-Frame-Options (DENY for admin pages)
- [ ] Verify X-Content-Type-Options (nosniff)
- [ ] Verify Referrer-Policy (strict-origin-when-cross-origin)
- [ ] Verify Permissions-Policy (geolocation=(), camera=(), microphone=())
- [ ] Run Security Headers check (securityheaders.com)
- [ ] Run SSL Labs test (ssllabs.com)

## Phase H: Backup + Disaster Recovery (Day 3)

- [ ] Configure automated database backups:
  - Supabase daily backup (built-in on paid plan)
  - Optional: pg_dump to external storage (S3/Backblaze)
- [ ] Document restore procedure:
  - How to restore from backup
  - Estimated downtime
  - Data loss window
- [ ] Document rollback plan:
  - How to revert to previous deployment
  - How to revert database migration
  - Communication template for users

## Phase I: Launch Readiness (Day 3)

- [ ] Create launch checklist:
  - [ ] All core flows tested on production
  - [ ] Error monitoring active
  - [ ] Uptime monitoring active
  - [ ] Backups configured
  - [ ] SSL valid
  - [ ] Security headers pass
  - [ ] Meta App published (or note: still in development — add test users)
  - [ ] Paymob live tested with real card
  - [ ] Email sending works (password reset)
  - [ ] Landing page looks professional
  - [ ] robots.txt + sitemap accessible
  - [ ] Social preview (OG) works
  - [ ] First user onboarding flow tested
- [ ] Prepare launch communication:
  - Welcome email for new users
  - Social media post(s)
  - Direct message to beta list
- [ ] Set up a "contact" or "support" channel (email or form)

## Phase J: Soft Launch (Day 3)

- [ ] Invite 3-5 trusted users to test on production
- [ ] Watch them use the product (observe, don't guide)
- [ ] Fix any critical issues immediately
- [ ] Collect feedback
- [ ] After 24 hours with no critical issues → proceed to public launch
