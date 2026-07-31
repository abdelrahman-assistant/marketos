# MarketOS — Owner Dashboard Release Gates

Each gate is a set of conditions that must be met before moving to the next phase.

**If any condition fails, STOP and fix before proceeding.**

---

## Gate 0: Before Phase 1 Starts (Foundation)

The project must have a solid foundation before building Settings Architecture.

**Current Status:** Mostly complete (Sprint D in progress)

- [x] All existing migrations applied (0017-0032)
- [x] All existing admin pages render without errors
- [x] `requirePlatformAdmin()` works correctly (verifies is_platform_admin RPC)
- [x] `tsc --noEmit` passes with zero errors
- [x] Owner sidebar navigation works correctly
- [x] Existing admin CRUD patterns verified (plans, workspaces, subscriptions, users)
- [x] No console errors on any existing owner page
- [x] Security gates on all admin actions
- [x] Dashboard ordering bug fixed
- [x] Publishing dashboard uses SQL aggregation
- [x] N+1 query fixes applied
- [x] Performance indexes created (0031)
- [x] AI usage aggregation RPCs created (0032)
- [x] Failure audit logging implemented
- [x] Secrets audit passed
- [ ] Migrations 0031 and 0032 applied to production DB
- [ ] `npx eslint --quiet` passes (errors only)

---

## Gate 1: Before Phase 2 Starts (Settings Architecture)

Settings Architecture must be fully functional before building Dashboard.

- [ ] Phase 1 QA passed (all items below checked)
- [ ] `system_settings` table exists and works
- [ ] `encrypted_secrets` table exists and works
- [ ] `integration_providers` table exists and works
- [ ] `integration_configs` table exists and works
- [ ] `SettingsService` implemented with fallback chain
- [ ] Encryption/decryption works for secrets
- [ ] All hardcoded provider values removed from code
- [ ] All configuration stored in database
- [ ] All secrets encrypted at rest
- [ ] Provider interfaces defined (Payments, AI, Storage, Social, Email, Analytics, Monitoring)
- [ ] `ProviderFactory` implemented with caching
- [ ] PaymobProvider implemented
- [ ] StripeProvider implemented
- [ ] OpenAIProvider implemented
- [ ] NaraRouterProvider implemented
- [ ] CloudinaryProvider implemented
- [ ] S3Provider implemented
- [ ] MetaProvider implemented
- [ ] TikTokProvider implemented
- [ ] ResendProvider implemented
- [ ] SmtpProvider implemented
- [ ] SentryProvider implemented
- [ ] PostHogProvider implemented
- [ ] All server actions updated to use SettingsService
- [ ] Settings page UI implemented with vertical navigation
- [ ] Provider configuration forms work
- [ ] Health check buttons work for all providers
- [ ] Test connection buttons work for all providers
- [ ] All configuration changes are audited
- [ ] `npx tsc --noEmit` passes
- [ ] Zero console errors on Settings page
- [ ] Non-admin users get 403 on Settings page
- [ ] Retrospective written for Phase 1

---

## Gate 2: Before Phase 3 Starts (Dashboard)

Dashboard must be fully functional before building Customers page.

- [ ] Phase 2 QA passed (all items below checked)
- [ ] Dashboard page exists at `/owner`
- [ ] Overview + Analytics + System Health merged into single page
- [ ] All fake data/placeholders removed
- [ ] KPI cards show real data:
  - [ ] Total Customers
  - [ ] Active Workspaces
  - [ ] MRR
  - [ ] Active Subscriptions
  - [ ] Published Today
  - [ ] Failed Jobs
  - [ ] Health Score
  - [ ] Content Published
- [ ] Plan Distribution chart works
- [ ] Top Workspaces list works
- [ ] Recent Activity feed works (last 10 audit logs)
- [ ] Action Center works (failed publishes, expiring trials, system warnings)
- [ ] Insights cards work
- [ ] Platform Health summary works
- [ ] All data sources are real (no placeholders)
- [ ] All widgets have loading states
- [ ] All widgets have empty states
- [ ] All widgets have error states with retry
- [ ] Dashboard loads in < 2 seconds
- [ ] Zero TypeScript errors in Dashboard files
- [ ] Zero console errors on Dashboard page
- [ ] Non-admin users get 403 on Dashboard
- [ ] Mobile responsive (375px) on Dashboard
- [ ] Keyboard navigation works on Dashboard
- [ ] Old URLs (`/owner/analytics`, `/owner/system-health`) redirect to `/owner`
- [ ] OwnerSidebar updated with 4 MVP pages + Future Pages section
- [ ] Retrospective written for Phase 2

---

## Gate 3: Before Phase 4 Starts (Customers)

Customers page must be fully functional before building Billing page.

- [ ] Phase 3 QA passed (all items below checked)
- [ ] Customers page exists at `/owner/customers`
- [ ] Customer list view works:
  - [ ] Search by email/name
  - [ ] Filter by status, plan
  - [ ] Sort by created_at, name, etc.
  - [ ] Pagination works
- [ ] Customer detail drawer works with tabs:
  - [ ] Profile tab: basic info, status, edit, suspend/unsuspend
  - [ ] Workspaces tab: all workspaces for customer, create, edit, suspend, archive
  - [ ] Members tab: all members across workspaces, change role, remove, suspend
  - [ ] Subscriptions tab: all subscriptions, change plan, cancel, reactivate
  - [ ] Usage tab: AI usage, publishing usage, storage usage
  - [ ] Payments tab: all payments, view details
  - [ ] Activity tab: timeline of all customer actions
- [ ] `getCustomerDetail()` server action works
- [ ] All CRUD operations work on all tabs
- [ ] All tabs have loading states
- [ ] All tabs have empty states
- [ ] All tabs have error states with retry
- [ ] Zero TypeScript errors in Customers files
- [ ] Zero console errors on Customers page
- [ ] Non-admin users get 403 on Customers
- [ ] Mobile responsive (375px) on Customers
- [ ] Keyboard navigation works on Customers
- [ ] Old URLs (`/owner/users`, `/owner/workspaces`, `/owner/members`) redirect to `/owner/customers`
- [ ] Retrospective written for Phase 3

---

## Gate 4: Before Phase 5 Starts (Billing)

Billing page must be fully functional before final polish.

- [ ] Phase 4 QA passed (all items below checked)
- [ ] Billing page exists at `/owner/billing`
- [ ] Billing page has tabs:
  - [ ] Overview tab: MRR, ARR, Total Revenue, Churn, Avg Revenue/Customer, charts
  - [ ] Plans tab: full CRUD, archive/restore
  - [ ] Subscriptions tab: all subscriptions, filters, change plan, cancel, reactivate
  - [ ] Transactions tab: all payments, filters, export CSV
  - [ ] Revenue tab: analytics by plan, customer, time
- [ ] MRR calculation is accurate
- [ ] ARR calculation is accurate
- [ ] Total Revenue calculation is accurate
- [ ] Churn Rate calculation is accurate
- [ ] Avg Revenue/Customer calculation is accurate
- [ ] Revenue charts work correctly
- [ ] Subscriptions by Plan chart works
- [ ] Revenue by Customer chart works
- [ ] Export CSV works for Transactions
- [ ] All tabs have loading states
- [ ] All tabs have empty states
- [ ] All tabs have error states with retry
- [ ] Zero TypeScript errors in Billing files
- [ ] Zero console errors on Billing page
- [ ] Non-admin users get 403 on Billing
- [ ] Mobile responsive (375px) on Billing
- [ ] Keyboard navigation works on Billing
- [ ] Old URLs (`/owner/plans`, `/owner/subscriptions`, `/owner/payments`) redirect to `/owner/billing`
- [ ] Retrospective written for Phase 4

---

## Gate 5: Before Launch (Polish)

All MVP pages must be production-ready.

- [ ] Phase 5 QA passed (all items below checked)
- [ ] All 4 MVP pages have loading states on all data fetches
- [ ] All 4 MVP pages have empty states on all lists/tables
- [ ] All 4 MVP pages have error states with retry on all failures
- [ ] All 4 MVP pages are mobile responsive (375px width, no horizontal scroll)
- [ ] All 4 MVP pages have keyboard navigation (Tab, Enter, Escape)
- [ ] Accessibility audit passed (WCAG 2.1 AA) on all MVP pages
- [ ] Performance optimized (LCP < 2s) on all MVP pages
- [ ] Console error cleanup complete (zero errors) on all MVP pages
- [ ] TypeScript strict mode passes (`npx tsc --noEmit`)
- [ ] ESLint passes with zero errors (`npx eslint --quiet`)
- [ ] Cross-browser testing passed (Chrome, Firefox, Safari, Edge)
- [ ] Production build succeeds (`npm run build`)
- [ ] All migrations applied to production database
- [ ] Database backups configured (daily, 7-day retention)
- [ ] Security audit passed
- [ ] All RLS policies verified on production data
- [ ] All admin pages require platform admin (403 for non-admins)
- [ ] All audit logging verified for admin actions
- [ ] Toast notifications appear on all mutations
- [ ] Dark mode works on all MVP pages
- [ ] Lighthouse: Performance >= 80, Accessibility >= 90 on all MVP pages
- [ ] All retrospectives written (Phases 1-5)
- [ ] All QA checklists passed (Phases 1-5)
- [ ] No critical or high-severity bugs

---

## MVP Complete Gate 🎯

**The Owner Dashboard MVP is complete only if ALL of the following pass.**

### Infrastructure
- [ ] All MVP migrations applied to production (0033, 0034)
- [ ] Database backups configured (daily, 7-day retention)
- [ ] Error monitoring active for MVP pages

### Environment
- [ ] All environment variables set in production
- [ ] No secrets committed to git
- [ ] Production build succeeds (`npm run build`)

### Core MVP Flows (Tested on Production)
- [ ] Dashboard: view KPIs, health, activity, insights
- [ ] Customers: list, search, filter, view detail, manage workspaces/members/subscriptions/payments
- [ ] Billing: view overview, manage plans, manage subscriptions, view transactions, view revenue
- [ ] Settings: view all settings, configure providers, test connections, save changes

### Data Integrity
- [ ] All data is real (no fake values, no placeholders)
- [ ] All calculations are accurate (MRR, ARR, churn, etc.)
- [ ] All provider configurations work correctly
- [ ] All health checks pass

### Monitoring
- [ ] Error monitoring active for MVP pages
- [ ] Admin action audit trail complete
- [ ] All mutations logged to admin_audit_logs

### Security
- [ ] All RLS policies verified on production data
- [ ] All MVP pages require platform admin (403 for non-admins)
- [ ] No hardcoded secrets in code
- [ ] All secrets encrypted at rest

### Quality
- [ ] All 5 phases complete
- [ ] All 5 retrospectives written
- [ ] All QA checklists passed
- [ ] No critical or high-severity bugs
- [ ] Performance acceptable (LCP < 2s on all MVP pages)
- [ ] Zero TypeScript errors
- [ ] Zero console errors on all MVP pages
- [ ] Zero ESLint errors

---

## Post-MVP Gates

### Gate 6: Before Publishing Consolidation

- [ ] MVP Complete Gate passed
- [ ] Publishing pages still functional
- [ ] No regressions in existing functionality

### Gate 7: Before Analytics Enhancement

- [ ] MVP Complete Gate passed
- [ ] Publishing Consolidation complete
- [ ] Analytics page still functional

### Gate 8: Before Support System

- [ ] MVP Complete Gate passed
- [ ] Publishing + Analytics complete
- [ ] Support page still functional

### Gate 9: Before Monitoring Enhancement

- [ ] MVP Complete Gate passed
- [ ] Publishing + Analytics + Support complete
- [ ] Audit Logs + AI Usage + System Health still functional

---

## Decision

### For MVP Launch:
When **Gate 5 (MVP Complete Gate)** passes:

1. ✅ **Owner Dashboard MVP is production-ready**
2. ✅ **Platform owner has complete control** over the system
3. ✅ **No code changes needed** for configuration
4. ✅ **All data is real and actionable**
5. ✅ **4 pages only** in main navigation

**DO NOT LAUNCH MVP** if any Gate 5 item fails. Fix the failure, re-check the gate, then proceed.

### For Post-MVP:
When **MVP Complete Gate** passes, proceed to Post-MVP phases in order:
1. Publishing Consolidation (Gate 6)
2. Analytics Enhancement (Gate 7)
3. Support System (Gate 8)
4. Monitoring Enhancement (Gate 9)
5. Advanced Features (Gate 10+)

Each Post-MVP phase must pass its gate before starting the next.
