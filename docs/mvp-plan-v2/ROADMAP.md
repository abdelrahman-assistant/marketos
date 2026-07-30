# MarketOS — MVP Roadmap v2

## Current State Analysis

### ✅ Fully Implemented

| Area | Phases | Status |
|------|--------|--------|
| Auth & Workspace | Phase 1 | Register, login, logout, password reset, workspace CRUD, sidebar navigation |
| Content Creation | Phase 2 | Content list, editor, autosave, status workflow, platform selection |
| AI Assistance | Phase 3 | Caption/hashtag/hook generation, improve writing, NaraRouter + mock fallback |
| Strategy | Phase 4 | Quick start, 4-step wizard, AI brand/audience/voice summary |
| Calendar | Phase 5 | Month view, content grouped by date, preview drawer, stats bar, filters |
| Dashboard & Share | Phase 7 | Today's scheduled content, recent activity, public share link |
| Planning & Campaigns | Phase 11 | Campaign CRUD, content assignment, campaign list |
| Media Library | Phase 13 | Cloudinary upload, media grid, attach to content |
| Team Features | Phase 16 | Invite flow, member list, role-based access (Editor/Viewer) |
| Publishing — Meta | Phase 9 | Facebook/Instagram auto-publish, publishing queue, connected accounts, calendar status, error handling with token refresh |
| Payments — Paymob | Phase 10 | Checkout flow, webhook with idempotency, subscription lifecycle (cancel/reactivate/expire), plans page, owner MRR/revenue stats, Paymob config UI |
| Owner Admin Pages | Extra | Users, Workspaces, Analytics, AI Usage, Audit Logs, Feature Flags, Settings, System Health (real checks) |
| Marketing & Landing | Sprint 4 | Branded share page (JSON-LD, OG/Twitter tags, workspace logo), robots.txt, sitemap.xml, landing page for unauthenticated users, default OG image |
| Analytics | Sprint 5 | Deterministic analytics from publish_logs, platform breakdown with success rate, 7d/30d/90d presets, AI insights with mock fallback |
| Final Polish | Sprint 6 | not-found.tsx, focus-visible ring, prefers-reduced-motion, tsc --noEmit clean (0 errors, 0 @ts-ignore), soft delete verified, toast/button/card consistency, 'use client' directives verified |
| Subscription Foundation | Extra | `system_settings`, `plan_features`, `subscription_events`, workspace-scoped subscriptions, FeatureService |

### 🟡 Partially Implemented

| Area | What Exists | What's Missing |
|------|-------------|----------------|
| Paymob env vars | system_settings config via UI | .env not actually set — needs real Paymob account |

### ❌ Not Yet Implemented

| Area | Original Phase | Why Critical |
|------|----------------|-------------|
| Production Deployment | — | Running on a real domain for real users |

## Sprint Plan

| # | Sprint | Duration | Revenue Impact |
|---|--------|----------|----------------|
| 1 | Plans & Subscription Management | 3 days | Enables plan/product management |
| 2 | Publishing — Meta | 10 days | Core premium feature |
| 3 | Payments — Paymob | 5 days | First revenue |
| 4 | Marketing & Landing | 3 days | User acquisition |
| 5 | Analytics | 5 days | User retention |
| 6 | Final Polish | 3 days | Production quality |
| 7 | Production Deployment & Launch 🚀 | 3 days | **Live on the internet** |

**Total remaining:** ~32 development days

### Dependency Graph

```
Subscription Foundation (done)
  │
  ├── Sprint 1 (Plans/Subscriptions UI)
  │     │
  │     ├── Sprint 2 (Publishing)
  │     │     │
  │     │     ├── Sprint 3 (Payments)
  │     │     │
  │     │     └── Sprint 5 (Analytics — needs published data)
  │     │
  │     └── Sprint 4 (Marketing — partially independent)
  │
  ├── Sprint 6 (Final Polish — all features need to exist first)
  │
  └── Sprint 7 (Deployment — everything must work first)
```

### Go/No-Go Decision Points

| After Sprint | Question | Action if No-Go |
|-------------|----------|-----------------|
| 1 | Can the owner manage plans? | Fix before inviting paying users |
| 2 | Does publishing work end-to-end? | Core value broken — stop and fix |
| 3 | Is anyone paying? | Rethink pricing or model |
| 7 | Is the site live on production? | Do NOT launch until this passes |

## Hardening Policy

Product Hardening is NOT a separate sprint. Every sprint includes hardening for its own pages:

- **Load states**: skeletons for every data fetch
- **Empty states**: helpful message + next action for every list/table
- **Error states**: human-readable message + retry for every failure
- **Mobile**: all layouts reflow on 375px width
- **Keyboard**: Tab, Enter, Escape navigation
- **Performance**: LCP < 2s, no layout shift
- **Console**: zero errors

The Final Polish sprint catches anything missed across all sprints.

## Engineering Standards

All sprints must respect:
- [Database Entity Standard](../../Docs/15-database-entity-standard.md)
- [CRUD Implementation Standard](../../Docs/14-crud-implementation-standard.md)
- [Platform Configuration Rules](../../Docs/platform-configuration-rules.md)
- [MarketOS Development Rules](../../Docs/MarketOS%20Development%20Rules.md)
- [MarketOS UI/UX Rules](../../Docs/MarketOS%20UI%20UX%20Rules.md)

## Design Principles

1. **No new database tables unless justified** — prefer adding columns to existing tables
2. **Server Actions over RPCs** — business logic lives in TypeScript, not SQL
3. **Workspace is the billing unit** — subscriptions belong to workspaces
4. **Configuration-driven** — business rules come from `system_settings`, not code
5. **Every sprint must be demo-able** — no partial features
6. **Hardening is part of every sprint** — never add unhardened code
