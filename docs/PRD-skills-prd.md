# MarketOS — Consolidated Product Requirements Document (skills/prd schema)

> Version: 2.0-consolidated
> Date: 2026-09-12
> Status: Draft for review
> Source: Consolidates `docs/PRD.md` (PortfolioHub) + `docs/PRD-BUSINESS.md` (MarketOS) into strict `skills/prd` schema
> Stack constraint: Keep current stack — Next.js 16 / React 19 / Prisma 5 / Postgres 16 / Redis 7 / Cloudinary / Firebase FCM / Paymob+Stripe / NaraRouter AI / Docker Compose

---

### 1. Executive Summary

**Problem Statement:** Freelancers, social media managers, and small agencies (2-10 people) in MENA/global run marketing across 6–9 disconnected tools (Notion/Docs, Sheets, Canva, WhatsApp, ChatGPT, Meta Suite, Trello, Drive), losing 2–3 hrs/day to context-switching, losing versions/files, and failing client review loops ("where is latest version?").

**Proposed Solution:** MarketOS — single multi-tenant workspace covering full lifecycle **strategy → planning → content → review → schedule → publish → analytics → showcase**, with cross-platform auto-publishing (Meta/X/TikTok), context-aware AI, team roles, Paymob/Stripe billing, and PortfolioHub work-to-publish showcase (`/u/[username]`).

**Success Criteria (Activation + MRR focused):**
1. Activation: Sign-up → first published post ≥25% by Month 3, ≥35% by Month 6, ≥45% by Month 12.
2. Funnel: Sign-up→workspace >80%, workspace→first post >60%, first post→publish >40%, publish→subscribe >15%.
3. Revenue: 25 paying subs (M3) → 150 (M6) → 800 (M12); MRR 11,500 EGP (M3) → 220,000 EGP (M12); monthly churn <8% → <5% → <4%.
4. Publishing reliability: publish success rate >95% (M3) → >98% (M6) → >99% (M12); queue latency p95 <5 min from scheduled time.
5. Performance: API p95 <500ms, LCP <2s, uptime >99.9%, error rate <0.1%.

---

### 2. User Experience & Functionality

**User Personas:**
- **Solo Freelancer (1-3 clients):** 1–5 social accounts, needs cheap, fast strategy-to-post loop, WTP $7–10/mo.
- **Social Media Manager (3-10 clients):** 5–20 accounts, needs calendar, approvals, cross-platform publish, WTP $20–50/mo.
- **Small Agency Owner (2-10 staff):** needs workspaces per client brand, roles (Owner/Admin/Editor/Viewer), client share links, portfolio to win deals, WTP $50–150/mo.
- **Creator / Consultant:** personal brand consistency, bilingual EN/AR, WhatsApp lead capture.

**User Stories + Acceptance Criteria:**

1. `As a freelancer, I want to create a workspace per client brand so that strategy, posts, files never mix.`
   - AC:
     - Create workspace in <3 clicks, <2s response; default roles assigned.
     - Workspace isolates Content, Strategy, PlanningDocument, Media, Campaign, Tasks, CalendarEvent.
     - Free plan enforces 1 workspace, Pro 5, Team 25 (server-side validated).

2. `As a strategist, I want to draft strategy with AI + templates so that I can share it with a client without login.`
   - AC:
     - Strategy Studio supports templates, SWOT board, brand voice fields.
     - AI draft completes in <15s p95, logged to `AiUsageLog` with daily quota (1K Pro / 5K Team).
     - Public share via `SharedLink`/`StrategyShare` renders read-only, no auth, <2s LCP.

3. `As a content manager, I want platform-specific post editor + calendar scheduling so that I publish once to Meta/X/TikTok.`
   - AC:
     - Post Studio live previews per platform; calendar drag/reschedule updates `CalendarEvent` + queue.
     - Connect Meta/X/TikTok via OAuth (`ConnectedAccount` stores encrypted tokens, auto-refresh).
     - Scheduled post publishes within ±5 min; failure retries 3x exponential backoff + FCM alert + `PublishLog` entry.
     - Free: 30 posts/mo no auto-publish; Pro: 500/mo; Team: 5K/mo (hard quota).

4. `As an agency owner, I want to invite team + share review links so that clients approve without accounts.`
   - AC:
     - Invite by email, roles enforced server-side on every mutation.
     - Public links for strategy/content/calendar expire/revoke; audit in `AdminAuditLog`.
     - Approval state transition recorded in `ContentVersion`.

5. `As a freelancer, I want a bilingual portfolio auto-filled from my workspace so that work → publish in 2 clicks.`
   - AC:
     - Split-pane builder, live preview, dnd-kit section reorder (Hero/About/Experience/Services/Skills/Projects/Footer) + visibility toggles.
     - EN/AR side-by-side inputs, RTL toggle, per-locale `<title>`/meta.
     - Workspace Picker embeds Strategy/Planning/Social/Media into `ProjectPage`/`ProjectItem` (`/u/[username]/projects/[slug]`).
     - Floating WhatsApp button routes to user number; draft vs published states distinct.

6. `As a subscriber, I want to pay in EGP via Paymob (later Stripe) and manage my plan so that billing never blocks publishing.`
   - AC:
     - Paymob checkout + idempotent webhook → `Subscription`/`Payment`/`SubscriptionEvent`; no duplicate charges on retry.
     - Plan downgrade/upgrade enforced on quotas immediately; failed payment → grace + FCM + email, no data loss.
     - Admin revenue view reflects MRR within 5 min of webhook.

**Non-Goals (explicitly NOT building):**
- Native iOS/Android apps (responsive web only).
- Social engagement inbox / listening / DMs beyond publishing.
- Video editor, Gantt/time-tracking, custom payment gateway.
- Custom domains v1 (PortfolioHub stays on `/u/[username]` until v1.1), multi-template gallery v1 (1 Classic template only), native contact-form-to-CRM v1 (WhatsApp/mailto only), white-label/marketplace/API until v2.0.

---

### 3. AI System Requirements

**Tool Requirements:**
- Provider: NaraRouter (current); all calls server-side only, keys in env, never exposed to client.
- Context injection: workspace Strategy + brand guidelines + content pillars + last 20 ContentItems; max prompt builder <8k tokens, truncate deterministically.
- Quotas: Pro 1K req/day, Team 5K req/day, enforced in Redis + persisted `AiUsageLog`; 429 with reset header when exceeded.
- Storage: prompts/outputs logged without PII beyond workspace scope; user can delete history (cascade).

**Evaluation Strategy:**
- Benchmark: 50 goldens (20 strategy drafts, 20 post rewrites EN/AR, 10 SWOT insights) with expected brand-voice + citation.
- Pass bar: ≥90% human-rated Accept (relevance + brand fit), citation/asset accuracy ≥95% for workspace-grounded answers, p95 latency <15s, zero cross-workspace leakage in 100 adversarial tests.
- Regression: run benchmark on prompt/model change; block deploy if pass <90% or leakage >0.
- Prod monitor: thumbs-down rate <10%, daily quota exhaustion alert, weekly sample audit (n=30).

---

### 4. Technical Specifications

**Architecture Overview:**
- Frontend: Next.js 16 App Router, React 19, Tailwind 4, Framer Motion, dnd-kit, TipTap, FullCalendar. Server Actions for mutations; API Routes for webhooks/cron/publish.
- Backend: Next.js Server Actions + Route Handlers; Auth custom JWT (`jose` + `bcryptjs`, `Session` table); middleware enforces workspace membership per request.
- Data: PostgreSQL 16 via Prisma 5 (47 models: User/Profile/Session, Workspace/Member, Content/Share/Comment/Version, Strategy/Template/Share/Comment/Version, ContentItem, PlanningDocument/Item/Share, CalendarEvent, SwotCard, Task, Campaign, Lead, ConnectedAccount, PublishLog, Media/MediaFile, Plan/Subscription/Event/Payment, AiUsageLog, AdminAuditLog, Referral, SharedLink, UserProfile/ProfilePage/PageSection/ProjectPage/ProjectItem/Testimonial/Service, FcmToken, SystemSetting).
- Queue/media/push: Redis 7 distributed lock for publish queue (Bull-equivalent); Cloudinary for media; Firebase FCM for publish success/fail.
- Deploy: Docker Compose (app + db + redis) on VPS; `wrangler.jsonc` only for cron worker; no new infra in this PRD.

**Integration Points:**
- Social OAuth: Meta (FB/IG), X, TikTok → `ConnectedAccount` (encrypted refresh tokens, auto-refresh job, re-auth prompt on revocation).
- Payments: Paymob (EGP, launch) + Stripe (global, v1.1) webhooks → idempotent `Payment` ingest, `Subscription` state machine (trial/active/past_due/canceled).
- Media: Cloudinary upload/sign/delete; 500MB Free / 10GB Pro / 50GB Team enforced pre-upload.
- Push/i18n: FCM per `FcmToken`; EN/AR dictionaries, RTL layout switch, no machine-translation in publish path.

**Security & Privacy:**
- Auth: bcrypt (cost 12), short JWT + rotating `Session`, rate-limit login 5/min/IP, `PasswordResetToken`/`EmailVerificationToken` single-use 1h expiry.
- Authz: every workspace query scoped by `WorkspaceMember`; Owner/Admin/Editor/Viewer matrix tested; public links are unguessable tokens, revocable.
- Data: soft-delete where client-facing, Prisma allowlist selects (no secret/token leakage), Cloudinary signed URLs, encrypted OAuth tokens at rest.
- Compliance: GDPR-ready delete-my-data (cascade user→workspaces), audit log for admin actions, no PII in AI logs beyond workspace ID.
- Validation: server-side zod-equivalent checks for quotas, file types (<10MB image, <100MB video), plan limits; error rate <0.1%.

---

### 5. Risks & Roadmap

**Phased Rollout:**

- **MVP (shipped — harden + launch, Weeks 1-4):** Freeze scope to existing 47-model schema. Tasks: prod domain+SSL, Paymob live keys, beta 10 users, fix publish retries/token refresh, portfolio draft states, basic page-view counter. Exit: 25 paying subs, publish success >95%.
- **v1.1 (Months 2-3, growth):** Custom domains (`/u/[x]` → CNAME), 3 portfolio templates, GA4/Meta Pixel slot, contact-form → `Lead`, approval workflow, recurring calendar, annual billing, referral rewards, AR landing + SEO. Exit: 150 subs, activation ≥35%.
- **v2.0 (Months 4-6, scale):** Stripe global, white-label reports, template marketplace, bulk ops (50-post schedule), public API + webhooks, content versioning/audit trail, advanced reach/engagement analytics. Exit: 800 subs, churn <4%.

**Technical Risks:**
| Risk | Impact | Mitigation |
|---|---|---|
| OAuth expiry / platform API change (Meta/X/TikTok) | Publish fail | Abstract adapter per platform; refresh job + backoff; monitor changelogs; re-auth UX + FCM |
| Queue failure / double-publish | Revenue + trust | Redis lock + idempotency key per CalendarEvent; max 3 retries; PublishLog dedupe |
| Single-server scale limit | Latency | Stateless app, Redis queue, Postgres pooling/indexes; horizontal split at >4k workspaces |
| Paymob webhook fraud/duplicates | Money loss | Signature verify + idempotent Payment upsert + SubscriptionEvent ledger |
| AI cost/latency spike | Margin | Daily quotas + prompt truncation + cache templates; kill-switch to disable AI per workspace |
| Bilingual content drift | Quality | Side-by-side required fields; RTL visual test in CI; no auto-translate on publish |

**Open decisions (need owner + date):** Egypt-first vs global launch (Launch); 30 posts/mo free limit (Launch); 7 vs 14-day Pro trial (Launch); annual discount % (M2); referral reward (M2); PWA vs native (M6).

*Verification before close: `npm run typecheck && npm run lint && npm run test`; publish e2e on staging (schedule→publish→FCM→PublishLog); Paymob sandbox checkout; EN/AR portfolio smoke.*
