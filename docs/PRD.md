# PRD — MarketOS (PortfolioHub)

> Product Requirements Document
> Status: Draft v1.0 · Last updated: 2026-08-28
> Scope: Marketing workspace SaaS for content creators (branded "PortfolioHub" in-app).

---

## 1. Overview

### 1.1 Problem
Content creators and small marketing teams juggle multiple social platforms (Facebook, Instagram, X, TikTok), asset libraries, editorial calendars, and client approvals across disconnected tools. They lack a single workspace that lets them plan, create, schedule, publish, and measure content — while keeping brand strategy and client collaboration in one place.

### 1.2 Product
**MarketOS** is a multi-tenant web workspace where creators manage workspaces (brands/clients), build marketing strategy, store media, plan campaigns on a calendar, and **auto-publish** to connected social accounts. It includes an AI assistant for strategy drafting, approval workflows, analytics, and subscription billing.

### 1.3 Current technical state (post-migration)
The project has been fully migrated off Supabase / Cloudflare / Vercel:
- **Backend:** Next.js 16 (App Router) + Prisma ORM + PostgreSQL (self-hosted).
- **Auth:** custom JWT sessions (`jose` + `bcryptjs` + `jsonwebtoken`); no third-party auth provider.
- **Deployment:** Docker Compose (`db` + `app`, Next `standalone` output), runs 100% locally — zero external cloud hosting dependency.
- **Kept external services (by decision):** Firebase (web push/FCM), Cloudinary (media storage), Meta/TikTok/X OAuth, Paymob + Stripe (billing).
- **Verified:** `docker compose build` + `up` succeed; `prisma migrate deploy` applies; `/api/health` returns `{"status":"ok","database":"connected"}`.

---

## 2. Goals & Non-Goals

### 2.1 Goals
- Give creators one workspace for strategy → content → scheduling → publishing → analytics.
- Reliable, conflict-free scheduled publishing across Meta, X, and TikTok.
- Self-serve onboarding, workspace/team management, and subscription billing.
- Fully local-runnable and VPS-deployable with Docker (no lock-in).

### 2.2 Non-Goals
- Building a native mobile app (web only, responsive).
- Becoming a full social media management suite (no listening/engagement inbox beyond publish + basic comments).
- Replacing Stripe/Paymob with custom payment rails.
- Multi-region / global compliance tooling (GDPR/PII tooling out of scope for v1).

---

## 3. Target Users

| Persona | Description | Key needs |
|---|---|---|
| **Solo Creator** | 1–5 accounts, personal brand | Easy scheduling, media library, basic analytics |
| **Agency Marketer** | Manages multiple client workspaces | Multi-workspace, members/roles, approvals, client shares |
| **Brand Admin** | Owns a workspace, pays subscription | Billing, admin controls, strategy templates |

---

## 4. Functional Requirements

### 4.1 Workspaces & Auth
- FR-1: Email/password signup & login with hashed passwords (`bcryptjs`); JWT session cookie.
- FR-2: Email verification + password reset (token tables present).
- FR-3: Workspace CRUD; owner + member model; invite members; roles (owner/admin/member).
- FR-4: Admin bootstrap via seed (`ADMIN_EMAIL`/`ADMIN_PASSWORD`).

### 4.2 Strategy Studio
- FR-5: Create/edit strategy docs with rich-text editor (Tiptap), templates gallery.
- FR-6: AI assistant panel to draft/refine strategy content.
- FR-7: Share strategy via public read link (`strategy-shares`, `shared-links`); comments/approval.

### 4.3 Content & Media
- FR-8: Content library (media grid, mockups) backed by Cloudinary storage.
- FR-9: Upload images/video; thumbnails; folder organization.
- FR-10: Content items with platform targeting, status (draft/scheduled/published), campaign linkage.

### 4.4 Planning & Calendar
- FR-11: Calendar view of scheduled/planned content (FullCalendar).
- FR-12: Planning documents per workspace; planning templates.
- FR-13: Campaigns grouping content; tasks & content-workflow states.

### 4.5 Publishing (core)
- FR-14: Connect accounts — Meta (Facebook/Instagram), X, TikTok — via OAuth.
- FR-15: Scheduled publishing queue processes due items; posts to the correct platform API.
- FR-16: Token refresh on expiry (X, TikTok); graceful failure + backoff (max retries = 3).
- FR-17: Publish-log per attempt; status `publishing`/`published`/`failed`; platform post URL captured.
- FR-18: Webhook receivers: Meta, TikTok (ingest platform events).

### 4.6 Analytics & Insights
- FR-19: Dashboard aggregates (per workspace); SWOT analysis view.
- FR-20: AI usage tracking/quotas (`ai-usage`).

### 4.7 Notifications
- FR-21: Firebase Cloud Messaging (FCM) web push on publish success/failure.

### 4.8 Billing
- FR-22: Subscription tiers (Pro/Team placeholders), Stripe publishable key + webhooks.
- FR-23: Paymob payment integration (regional/Egypt). `payments/create` + `payments/webhook`.

### 4.9 Admin & System
- FR-24: Admin area (user/workspace administration, data export).
- FR-25: Cron routes: `check-expired` (subscriptions), `post-reminder`, `run` (publishing queue).
- FR-26: Health endpoint (`/api/health`) for uptime/DB checks.

---

## 5. User Stories (selected)
- *As a creator, I want to connect my Instagram and schedule 5 posts so they publish automatically.*
- *As an agency, I want to share a strategy doc with a client via a private link so they can comment without a login.*
- *As an admin, I want a workspace to expire if unpaid so revenue is protected.*

---

## 6. Technical Architecture

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| API | Next Route Handlers (`src/app/api/**`) |
| ORM / DB | Prisma + PostgreSQL 16 |
| Auth | JWT (`jose`) + `bcryptjs` sessions |
| Realtime/Queue | In-process publishing queue (in-memory lock; see note) |
| Media | Cloudinary |
| Push | Firebase Cloud Messaging |
| Billing | Stripe (placeholders) + Paymob |
| Infra | Docker Compose: `postgres:16-alpine` + Next `standalone` `app` |
| Env | `.env` (Compose reads); secrets excluded from image |

**Note (known limitation):** the publishing queue uses an in-memory lock (`src/lib/publishing/queue.ts`). For multiple app replicas this must become a DB/Redis lock — single-replica Docker deploy is fine as-is.

---

## 7. Success Metrics
- % of scheduled posts published without manual intervention (target ≥ 98%).
- Time-to-first-publish for new users (onboarding funnel).
- Active workspaces & paid subscriptions (billing conversion).
- `/api/health` uptime ≥ 99.9% on VPS.

---

## 8. Milestones / Roadmap
- **M1 (done):** Migration to Prisma + PostgreSQL + Docker; remove Supabase/Cloudflare/Vercel.
- **M2:** Harden publishing reliability (retry/backoff, multi-replica lock).
- **M3:** Billing GA (Stripe + Paymob live keys, webhooks verified).
- **M4:** Analytics depth (per-platform reach/engagement).
- **M5:** Public strategy share improvements (password/domain gating).

---

## 9. Risks & Open Questions
- **Multi-replica lock:** in-memory queue lock breaks horizontal scaling (decide DB vs Redis).
- **Billing keys:** Stripe/Paymob are placeholders — not live; payments non-functional until configured.
- **External deps:** Cloudinary/Firebase/Meta/TikTok/X remain third-party; outage/ToS risk.
- **Secrets hygiene:** `.env` holds real keys; ensure not committed (already gitignored).

---

## 10. Out of Scope (explicit)
- Native mobile apps, social engagement inbox, custom payment gateway, internationalization beyond current locales, advanced RBAC.
