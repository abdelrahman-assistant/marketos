# MarketOS — Owner Dashboard MVP Roadmap

## Vision

**The Owner Dashboard is a control center, not an application.**

The owner should operate the entire SaaS from **4 pages only**:
1. **Dashboard** — Platform overview
2. **Customers** — Customer Management Center
3. **Billing** — Money Management Center  
4. **Settings** — Operating System

Everything else is **Future Pages** — documented but not in MVP.

---

## Current State

### ✅ Existing Functionality (Pre-MVP)

| Area | Location | Status | Notes |
|------|----------|--------|-------|
| Overview Dashboard | `/owner` | Partial | Has KPIs but some fake data, needs consolidation |
| Users Management | `/owner/users` | Functional | CRUD + suspend/unsuspend |
| Workspaces Management | `/owner/workspaces` | Functional | CRUD + suspend/archive/restore |
| Plans Management | `/owner/plans` | Functional | CRUD + archive/restore |
| Subscriptions Management | `/owner/subscriptions` | Functional | CRUD + change plan/cancel/reactivate |
| Payments | `/owner/payments` | Functional | Read-only with filtering |
| Analytics | `/owner/analytics` | Partial | Read-only, placeholder UI |
| System Health | `/owner/system-health` | Functional | Real API checks |
| Settings | `/owner/settings` | Partial | Paymob config only, hardcoded |
| Publishing | `/owner/publishing*` | Functional | 4 separate pages |
| AI Usage | `/owner/ai-usage` | Partial | Page shell, placeholder UI |
| Audit Logs | `/owner/audit-logs` | Functional | Table + export |
| Feature Flags | `/owner/feature-flags` | Partial | UI with local state |
| Support | `/owner/support` | Partial | Page shell, sample data |
| Content | `/owner/content` | Functional | Full CRUD |
| Members | `/owner/members` | Functional | Full CRUD |

### ❌ Problems to Fix in MVP

1. **Too many pages** — 16+ navigation items
2. **Hardcoded values** — Settings has hardcoded Paymob config
3. **Fragmented data** — Customer info split across Users, Workspaces, Members, Subscriptions, Payments
4. **Fragmented money** — Plans, Subscriptions, Payments are separate
5. **No universal provider system** — Switching providers requires code changes
6. **Fake data** — Some pages show placeholder/fallback values instead of real data

---

## MVP Architecture (4 Pages)

See `docs/admin-redesign/` for complete architecture documentation.

```
Owner Dashboard (MVP)
├── Dashboard      → Platform overview (KPIs, health, activity)
├── Customers      → Customer Management Center (everything about customers)
├── Billing        → Money Management Center (everything about revenue)
└── Settings       → Operating System (everything configurable)

Future Pages (Post-MVP)
├── Publishing
├── Analytics
├── Support
├── Audit Logs
├── AI Usage
├── System Health
├── Content
├── Members
├── Reports
├── Notifications
└── Automation
```

---

## MVP Roadmap

### Phase 0: Foundation (Current — Sprint D)

**Goal:** Fix critical issues before MVP development.

**Scope:**
- [x] Security gates on all admin actions (`requirePlatformAdmin()`)
- [x] Dashboard ordering bug fix (planSubCounts)
- [x] Publishing dashboard SQL aggregation (not load-everything)
- [x] N+1 query fixes (batched email resolution)
- [x] Performance indexes (migration 0031)
- [x] AI usage aggregation RPCs (migration 0032)
- [x] Failure audit logging (AuditService.logError)
- [x] Secrets audit (no hardcoded secrets in client)
- [ ] Apply migrations 0031 and 0032 to production DB
- [ ] Run ESLint, fix real errors

**Acceptance Criteria:**
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npx eslint --quiet` passes (errors only, warnings allowed)
- [ ] All migrations applied to production
- [ ] No silent `catch {}` in admin code
- [ ] All critical mutations have audit logging

---

### Phase 1: Settings Architecture

**Goal:** Build the Operating System — all configuration in one place.

**Scope:**
- [ ] Create `system_settings` table
- [ ] Create `encrypted_secrets` table
- [ ] Create `integration_providers` table
- [ ] Create `integration_configs` table
- [ ] Implement `SettingsService` with fallback chain (DB → Secrets → ENV → Default)
- [ ] Implement encryption/decryption for secrets
- [ ] Migrate all hardcoded values to database settings
- [ ] Create provider interfaces (Payments, AI, Storage, Social, Email, Analytics, Monitoring)
- [ ] Implement ProviderFactory with caching
- [ ] Implement PaymobProvider, StripeProvider
- [ ] Implement OpenAIProvider, NaraRouterProvider
- [ ] Implement CloudinaryProvider, S3Provider
- [ ] Implement MetaProvider, TikTokProvider
- [ ] Implement ResendProvider, SmtpProvider
- [ ] Implement SentryProvider, PostHogProvider
- [ ] Update all server actions to use SettingsService
- [ ] Build Settings page UI with vertical navigation
- [ ] Add provider configuration forms
- [ ] Add health check and test connection buttons
- [ ] Add audit logging for all configuration changes

**Files Modified:**
- `supabase/migrations/0033_settings_tables.sql` (new)
- `supabase/migrations/0034_integration_providers.sql` (new)
- `src/lib/services/SettingsService.ts` (new)
- `src/lib/providers/ProviderFactory.ts` (new)
- `src/lib/providers/payments/*.ts` (new)
- `src/lib/providers/ai/*.ts` (new)
- `src/lib/providers/storage/*.ts` (new)
- `src/lib/providers/social/*.ts` (new)
- `src/lib/providers/email/*.ts` (new)
- `src/lib/providers/monitoring/*.ts` (new)
- `src/app/owner/settings/page.tsx` (rewrite)
- All admin action files (update to use SettingsService)

**Acceptance Criteria:**
- [ ] All hardcoded provider values removed from code
- [ ] All configuration stored in database
- [ ] All secrets encrypted at rest
- [ ] Switching providers requires only Settings changes
- [ ] Health checks run automatically
- [ ] Test connection works for all providers
- [ ] Fallback chain works (DB → Secrets → ENV → Default → Error)
- [ ] Settings page is fully functional
- [ ] All configuration changes are audited
- [ ] `npx tsc --noEmit` passes
- [ ] Zero console errors on Settings page

**Estimated Duration:** 10-14 days

---

### Phase 2: Dashboard Consolidation

**Goal:** Single source of truth for platform health.

**Scope:**
- [ ] Merge Overview + Analytics + System Health into single Dashboard
- [ ] Remove fake data/placeholders, ensure all data is real
- [ ] Add KPI cards: Total Customers, Active Workspaces, MRR, Active Subscriptions, Published Today, Failed Jobs, Health Score, Content Published
- [ ] Add Plan Distribution chart
- [ ] Add Top Workspaces list
- [ ] Add Recent Activity feed (last 10 audit logs)
- [ ] Add Action Center (failed publishes, expiring trials, system warnings)
- [ ] Add Insights cards (auto-generated from data)
- [ ] Add Platform Health summary
- [ ] Ensure all data sources are real (no placeholders)
- [ ] Add loading states for all widgets
- [ ] Add empty states for all widgets
- [ ] Add error states with retry for all widgets
- [ ] Update OwnerSidebar to show only 4 MVP pages
- [ ] Add Future Pages section (collapsed)

**Files Modified:**
- `src/app/owner/page.tsx` (rewrite)
- `src/app/owner/analytics/page.tsx` (delete or redirect)
- `src/app/owner/system-health/page.tsx` (delete or redirect)
- `src/components/OwnerSidebar.tsx` (update navigation)

**Acceptance Criteria:**
- [ ] Single `/owner` page with all overview data
- [ ] All data is real (no fake values, no placeholders)
- [ ] All widgets have loading, empty, error states
- [ ] Dashboard loads in < 2 seconds
- [ ] Zero console errors
- [ ] Mobile responsive (375px)
- [ ] Keyboard navigation works
- [ ] Old URLs redirect to new location

**Estimated Duration:** 5-7 days

---

### Phase 3: Customers Page

**Goal:** Customer Management Center — everything about a customer in one place.

**Scope:**
- [ ] Create `/owner/customers` page
- [ ] Customer list view with search, filter, sort, pagination
- [ ] Customer detail drawer with tabs:
  - [ ] Profile tab (basic info, status, actions)
  - [ ] Workspaces tab (all workspaces for this customer)
  - [ ] Members tab (all members across all workspaces)
  - [ ] Subscriptions tab (all subscriptions for this customer)
  - [ ] Usage tab (AI, publishing, storage usage)
  - [ ] Payments tab (all payments for this customer)
  - [ ] Activity tab (timeline of all customer actions)
- [ ] Create `getCustomerDetail()` server action
- [ ] Migrate Users page functionality to Customers
- [ ] Migrate Workspaces page functionality to Customers
- [ ] Migrate Members page functionality to Customers
- [ ] Migrate Subscriptions page functionality (per-customer view) to Customers
- [ ] Migrate Payments page functionality (per-customer view) to Customers
- [ ] Add loading states for all views
- [ ] Add empty states for all views
- [ ] Add error states with retry for all views

**Files Modified:**
- `src/app/owner/customers/page.tsx` (new)
- `src/app/owner/customers/[id]/page.tsx` (optional, or use drawer)
- `src/lib/actions/admin-customers.ts` (new)
- `src/app/owner/users/page.tsx` (delete or redirect)
- `src/app/owner/workspaces/page.tsx` (delete or redirect)
- `src/app/owner/members/page.tsx` (delete or redirect)

**Acceptance Criteria:**
- [ ] All customer data accessible from single page
- [ ] Customer detail shows all related data (workspaces, members, subscriptions, payments, usage, activity)
- [ ] All CRUD operations work
- [ ] All states: loading, empty, error
- [ ] Mobile responsive
- [ ] Keyboard navigation
- [ ] Zero console errors
- [ ] Old URLs redirect to new location

**Estimated Duration:** 7-10 days

---

### Phase 4: Billing Page

**Goal:** Money Management Center — everything about revenue in one place.

**Scope:**
- [ ] Create `/owner/billing` page with tabs:
  - [ ] Overview tab (MRR, ARR, Total Revenue, Churn, Avg Revenue/Customer, charts)
  - [ ] Plans tab (plan management, full CRUD)
  - [ ] Subscriptions tab (all subscriptions, filters, actions)
  - [ ] Transactions tab (all payments, filters, export)
  - [ ] Revenue tab (analytics by plan, customer, time)
- [ ] Migrate Plans page functionality to Billing/Plans
- [ ] Migrate Subscriptions page functionality to Billing/Subscriptions
- [ ] Migrate Payments page functionality to Billing/Transactions
- [ ] Add revenue analytics and charts
- [ ] Add export functionality (CSV)
- [ ] Add loading states for all tabs
- [ ] Add empty states for all tabs
- [ ] Add error states with retry for all tabs

**Files Modified:**
- `src/app/owner/billing/page.tsx` (new)
- `src/lib/actions/admin-billing.ts` (new)
- `src/app/owner/plans/page.tsx` (delete or redirect)
- `src/app/owner/subscriptions/page.tsx` (delete or redirect)
- `src/app/owner/payments/page.tsx` (delete or redirect)

**Acceptance Criteria:**
- [ ] All financial data accessible from single page
- [ ] All CRUD operations work
- [ ] Revenue analytics are accurate
- [ ] Export works correctly
- [ ] All states: loading, empty, error
- [ ] Mobile responsive
- [ ] Keyboard navigation
- [ ] Zero console errors
- [ ] Old URLs redirect to new location

**Estimated Duration:** 5-7 days

---

### Phase 5: Polish & Production Readiness

**Goal:** Make the 4 MVP pages production-ready.

**Scope:**
- [ ] Loading states on all pages
- [ ] Empty states on all pages
- [ ] Error states with retry on all pages
- [ ] Mobile responsiveness (375px width) on all pages
- [ ] Keyboard navigation on all pages
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Performance optimization (LCP < 2s)
- [ ] Console error cleanup (zero errors)
- [ ] TypeScript strict mode
- [ ] ESLint fixes
- [ ] Cross-browser testing
- [ ] Production build testing
- [ ] Database migration verification
- [ ] Security audit

**Acceptance Criteria:**
- [ ] All 4 MVP pages are fully functional
- [ ] All pages have loading, empty, error states
- [ ] All pages are mobile responsive
- [ ] All pages have keyboard navigation
- [ ] Zero TypeScript errors
- [ ] Zero console errors
- [ ] Lighthouse: Performance >= 80, Accessibility >= 90
- [ ] Production build succeeds
- [ ] All migrations applied to production
- [ ] Security audit passed

**Estimated Duration:** 5-7 days

---

## Post-MVP Roadmap

See `docs/admin-redesign/07-FUTURE_PAGES.md` for complete list.

### Phase 6: Publishing Consolidation (Post-MVP Phase 1)

**Goal:** Consolidate Publishing pages into single page with tabs.

**Scope:**
- Merge `/owner/publishing`, `/owner/publishing/queue`, `/owner/publishing/history`, `/owner/publishing/webhooks`
- Single page with Dashboard, Queue, History, Webhooks tabs
- All existing functionality preserved

**Priority:** High
**Estimated Duration:** 3-5 days

---

### Phase 7: Analytics Enhancement (Post-MVP Phase 2)

**Goal:** Advanced insights and reporting.

**Scope:**
- Enhance Analytics page with advanced charts
- Add reporting functionality
- Add scheduled report delivery

**Priority:** Medium
**Estimated Duration:** 5-7 days

---

### Phase 8: Support System (Post-MVP Phase 2)

**Goal:** Full customer support ticket management.

**Scope:**
- Complete Support page functionality
- Conversation threads
- Status management
- Priority management

**Priority:** Medium
**Estimated Duration:** 3-5 days

---

### Phase 9: Monitoring Enhancement (Post-MVP Phase 2)

**Goal:** Full observability.

**Scope:**
- Complete Audit Logs functionality
- Full AI Usage tracking
- Detailed System Health monitoring

**Priority:** Medium
**Estimated Duration:** 3-5 days

---

### Phase 10: Advanced Features (Post-MVP Phase 3-4)

**Scope:**
- Content moderation
- Reports
- Notifications
- Automation

**Priority:** Low
**Estimated Duration:** Variable

---

## Dependency Graph

```
Foundation (Phase 0)
│
├── Settings Architecture (Phase 1) — requires Foundation
│   │
│   └── All other phases require Settings
│
├── Dashboard Consolidation (Phase 2) — requires Settings
│
├── Customers Page (Phase 3) — requires Settings + Dashboard
│
├── Billing Page (Phase 4) — requires Settings + Dashboard
│
└── Polish (Phase 5) — requires Phases 1-4

Post-MVP:
├── Publishing (Phase 6) — requires MVP complete
├── Analytics (Phase 7) — requires MVP complete
├── Support (Phase 8) — requires MVP complete
├── Monitoring (Phase 9) — requires MVP complete
└── Advanced (Phase 10+) — requires Post-MVP Phases 6-9
```

---

## Go/No-Go Decision Points

| After Phase | Question | Action if No-Go |
|------------|----------|-----------------|
| 0 | Is foundation solid? | Fix before Phase 1 |
| 1 | Is Settings architecture complete? | Fix before Phase 2 |
| 2 | Is Dashboard functional? | Fix before Phase 3 |
| 3 | Can admins manage customers? | Fix before Phase 4 |
| 4 | Can admins manage billing? | Fix before Phase 5 |
| 5 | Are all MVP pages production-ready? | Fix before launch |

---

## Hardening Policy

**Hardening is NOT a separate phase.** Every phase includes hardening:

- ✅ Load states: skeletons for every data fetch
- ✅ Empty states: helpful message + next action for every list/table
- ✅ Error states: human-readable message + retry for every failure
- ✅ Mobile: all layouts reflow on 375px width
- ✅ Keyboard: Tab, Enter, Escape navigation
- ✅ Performance: LCP < 2s, no layout shift
- ✅ Console: zero errors
- ✅ Audit: every mutation logs to admin_audit_logs
- ✅ Permissions: every action checks `requirePlatformAdmin()`
- ✅ TypeScript: zero errors
- ✅ ESLint: zero errors (warnings allowed)

---

## Engineering Standards

All phases must respect:
- Database Entity Standard
- CRUD Implementation Standard
- Platform Configuration Rules
- MarketOS Development Rules
- MarketOS UI/UX Rules

**New Standards:**
- No hardcoded provider values in code
- All configuration in Settings
- All secrets encrypted
- Universal provider interface for all integrations

---

## Success Criteria

### MVP Complete (After Phase 5)

The Owner Dashboard MVP is complete when:

1. ✅ Only 4 pages in main navigation (Dashboard, Customers, Billing, Settings)
2. ✅ All customer data accessible from Customers page
3. ✅ All financial data accessible from Billing page
4. ✅ All configuration accessible from Settings page
5. ✅ No hardcoded provider values in code
6. ✅ Switching providers requires only Settings changes
7. ✅ All data is real (no fake values, no placeholders)
8. ✅ Every page has loading, empty, error states
9. ✅ Every page is mobile responsive
10. ✅ Every page has keyboard navigation
11. ✅ Zero TypeScript errors
12. ✅ Zero console errors
13. ✅ All migrations applied to production
14. ✅ Security audit passed
15. ✅ Performance acceptable (LCP < 2s)

### Production Launch

The Owner Dashboard can be launched when:

1. ✅ MVP Complete criteria all pass
2. ✅ All environment variables set in production
3. ✅ No secrets committed to git
4. ✅ Production build succeeds
5. ✅ Database backups configured
6. ✅ Error monitoring active
7. ✅ Audit trail complete
8. ✅ All RLS policies verified
9. ✅ All admin pages require platform admin

---

## Decision

When all MVP Complete criteria are met:

1. **Owner Dashboard is production-ready**
2. **Platform owner has complete control** over the system
3. **No code changes needed** for configuration
4. **All data is real and actionable**

If any MVP Complete criterion fails → **DO NOT CONSIDER MVP COMPLETE**. Fix the failure, re-check, then proceed.

---

## Timeline Summary

| Phase | Name | Duration | Priority |
|-------|------|----------|----------|
| 0 | Foundation | Current | Critical |
| 1 | Settings Architecture | 10-14 days | Critical |
| 2 | Dashboard Consolidation | 5-7 days | High |
| 3 | Customers Page | 7-10 days | High |
| 4 | Billing Page | 5-7 days | High |
| 5 | Polish | 5-7 days | High |
| **MVP Total** | | **32-45 days** | |
| 6 | Publishing | 3-5 days | Medium |
| 7 | Analytics | 5-7 days | Medium |
| 8 | Support | 3-5 days | Medium |
| 9 | Monitoring | 3-5 days | Medium |
| 10+ | Advanced | Variable | Low |

**Note:** Phase 0 (Foundation) is mostly complete. Remaining items can be done in parallel with Phase 1.
