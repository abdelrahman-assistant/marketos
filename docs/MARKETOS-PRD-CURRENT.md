# MarketOS — Product Requirements Document (Current State)

> Version: 1.0-current · Date: 2026-09-12 · Status: Audit of the real repository
> Method: inspected `src/app` routes, navigation config, components, Server Actions, Prisma schema, and config. Statuses used: **IMPLEMENTED** (usable today) · **PARTIALLY IMPLEMENTED** (works but incomplete) · **PLANNED / DOCUMENTED** (in old specs, not in app) · **BACKEND ONLY** (model/API exists, no full UI) · **UI ONLY** (UI exists, function incomplete/mocked) · **MISSING** (expected, absent) · `Not verified in current repository` where unverifiable.

---

## 1. Executive Summary

**MarketOS** is a multi-tenant, workspace-based marketing operations SaaS for freelancers, social media managers, and small agencies (MENA-first, Arabic + English). One account holds many **Workspaces** (typically one per client/brand). Inside a workspace the user runs the full lifecycle: **brand strategy → SWOT → monthly planning → content creation with review/approval → calendar scheduling → auto-publishing to Facebook, Instagram, TikTok, X → publishing analytics**, and can share work with clients through **no-login public links**. A second product surface, the **Portfolio system** (user-level, not workspace-level), turns finished work into a public bilingual portfolio at `/u/[username]` with project case-study pages.

Reality check: the workspace operations loop is **largely implemented** (strategy, planning, content + approvals, calendar, queue-based publishing, team roles, Paymob billing, EN/AR). The portfolio builder is **real and usable but single-template** with no custom domains, no view analytics, and no working contact form. Social publishing covers **4 platforms with real OAuth + queue**, but LinkedIn/YouTube/Threads are editor-only, X is exposed to 2026 pay-per-use billing, TikTok public posting needs platform audit, and Meta needs App Review before multi-client use. Analytics measures **MarketOS's own publishing**, not social reach. AI exists behind a pluggable provider with plan quotas. No native mobile app, no Stripe, no outgoing-email infrastructure verified.

---

## 2. Product Vision

One workspace per client where strategy, plans, content, calendar, publishing, and proof-of-work live together — replacing the Notion + Sheets + Canva + WhatsApp + Meta Suite + ChatGPT + Trello sprawl — with a public portfolio as the acquisition/showcase layer. The repo implements this vision's structure faithfully; the gaps are mostly launch-readiness (platform approvals, billing coverage, portfolio growth features) rather than missing core modules.

---

## 3. Problem Statement

Marketing operators lose 2–3 hrs/day switching tools; versions and approvals scatter across chat threads; publishing is manual per platform; reporting is hand-built; and freelancers re-format the same work again to win the next client. MarketOS answers with: workspaces per brand, strategy-before-content, plan-driven calendar, review workflow, one-click scheduled publishing with logs, client share links, and work-to-portfolio showcase. All of these exist in the repo at IMPLEMENTED or PARTIAL status (see §27).

---

## 4. Target Users

- **Primary:** solo freelancers and social media managers (1–10 clients), small agencies (2–10 staff) — Egypt/MENA first, EN/AR required.
- **Secondary:** content creators (personal brand consistency), in-house brand managers at SMBs, marketing consultants delivering client-facing plans.
- **Roles in-app:** workspace **Admin** (owns settings/billing, invites managers), **Manager** (runs operations, reviews content, invites employees), **Employee** (works assigned tasks/content, uploads media). Legacy owner/editor/viewer labels are migrated to this trio (`src/lib/permissions.ts`).

---

## 5. Product Architecture / Hierarchy

```text
User (account: credentials, profile, portfolio, subscription)
 ↓ owns / is member of
Workspace (one per client/brand: strategy, SWOT, plans, content, calendar,
           tasks, media, social connections, members, analytics)
 ↓ modules
Content · Strategy · SWOT · Planning · Calendar · Tasks · Files · Analytics · Members · Settings
 ↓ outputs
Scheduled posts → Publishing queue → Platform APIs → PublishLog → FCM alerts
Public share links (strategy / content / planning / calendar / SWOT / file)
 ↓ separate surface
Portfolio (USER-level: profile + pages + sections + projects → /u/[username])
```

Portfolio is deliberately **outside** workspaces: `UserProfile/ProfilePage/ProjectPage` attach to the user, while a builder-side Workspace Picker lets users pull workspace assets into case studies.

---

## 6. Workspace Model

- **What a workspace represents:** one client/brand space. Users create more workspaces as they sign more clients (`/workspace/create`, plan-limited).
- **What belongs to a workspace:** strategies, SWOT cards, planning docs + items, content + versions/comments, calendar events, tasks, media, connected social accounts, publish logs, members + roles, per-workspace analytics. Prisma scoping is consistently `workspaceId` with cascade deletes.
- **Data isolation:** every workspace route requires membership (`requireWorkspaceAccess`), module minimums enforced (settings=admin, billing=admin, members=manager). Publish path asserts account and content share the workspace (`src/lib/publishing/validation.ts`).
- **What belongs to the user (global):** account, portfolio/profile, FCM tokens, subscription, connected-account grantorship (`ConnectedAccount.userId`), uploaded `MediaFile`s.
- **Shared globally:** plan catalog, strategy templates, referral records, admin/audit data.
- **No Client/Brand entity exists.** "Client" = a workspace by convention. Campaigns/Leads exist as models without dedicated UI (BACKEND ONLY, §27).

---

## 7. Navigation & Product Map

Two navigations coexist (transitional architecture — both live):

```text
MarketOS
├── / (marketing landing) · /contact · /privacy · /terms · /data-deletion
├── Auth: /login · /register · /reset-password · /verify-email · /update-password · /accept-invite · /auth/callback · /owner
├── Workspaces: /workspace (directory) · /workspace/create · /workspace/[id]/
│   ├── Work: dashboard · tasks · content (list/new/detail) · library · media(files)
│   ├── Strategy: swot · strategy (list/templates/detail) · planning (list/detail)
│   ├── Calendar: calendar
│   ├── Insights: (hidden from sidebar — analytics route intact)
│   ├── Team: members (manager+)
│   └── Settings: settings (admin) · settings/billing (admin)
├── Legacy global (still live): /calendar · /content · /strategy (+wizard/templates/quick-start) · /planning
│   · /swot · /media · /analytics · /plans · /publishing · /settings (+/accounts)
├── Portfolio: /profile/builder (private) · /u/[username] · /u/[username]/projects/[slug] (public)
├── Public shares (no login): /share/strategy|content|planning|calendar|swot|file|…
└── Admin: /admin · analytics · audit · revenue · settings · workspaces
```

Source of truth: `src/lib/navigation.ts` (`GLOBAL_NAV_ITEMS`, `WORKSPACE_NAV_GROUPS`, `WORKSPACE_MODULE_MIN_ROLE`). Note the workspace sidebar's Insights group is intentionally empty — analytics pages exist but are unlinked.

---

## 8. Workspace Pages

### Dashboard — `/workspace/[id]/dashboard` — IMPLEMENTED
Purpose: daily overview. Shows metric cards (incl. active campaigns count), progress, upcoming items, activity feed. Data: `getWorkspaceDashboardData`.

### Tasks — `/workspace/[id]/tasks` — IMPLEMENTED
Purpose: team task tracking. List + board views with drag-between-statuses, search, assignment. Statuses mirror content flow.

### Content — `/workspace/[id]/content`, `/new`, `/[contentId]` — IMPLEMENTED
Purpose: create/edit posts with platform previews, assignment, review transitions, scheduling fields. See §11.

### Library — `/workspace/[id]/library` — IMPLEMENTED
Purpose: reusable content-item repository (`ContentItem` types) feeding creation. Manager: `ContentLibraryManager`.

### Files — `/workspace/[id]/media` — IMPLEMENTED
Purpose: Cloudinary-backed media library + document uploads. Plan storage gating applies (heuristic-based, §18).

### SWOT — `/workspace/[id]/swot` — IMPLEMENTED
Purpose: categorized analysis board with priorities, notes, reorder/move, insights panel, generate-strategy-from-SWOT, shareable. See §10.

### Strategy — `/workspace/[id]/strategy`, `/templates`, `/[strategyId]` — IMPLEMENTED
Purpose: brand strategy studio with sidebar meta, templates gallery, AI assistant, versioning, comments, public sharing. See §10.

### Planning — `/workspace/[id]/planning`, `/[planDocId]` — IMPLEMENTED
Purpose: spreadsheet-like monthly plans (platform/topic/goal/pillar/campaign/CTA/status), templates, sharing. See §12.

### Marketing Calendar — `/workspace/[id]/calendar` — IMPLEMENTED
Purpose: unified month/week/day view merging content + tasks + planning + events + holidays + campaigns. Drag-drop reschedule, filters, quick-create, post drawer. See §12.

### Analytics — `/workspace/[id]/analytics` — PARTIALLY IMPLEMENTED
Purpose: publishing performance (success rate, by-platform, 14-day series, failures). Route works; hidden from sidebar; no social-reach or portfolio metrics. See §15.

### Members — `/workspace/[id]/members` (manager+) — PARTIALLY IMPLEMENTED
Purpose: list members, invite via link (`/accept-invite?token=`), change roles, remove. No outgoing invitation e-mail verified (link-only). See §17.

### Workspace Settings — `/workspace/[id]/settings` (admin) — IMPLEMENTED
Purpose: workspace profile/status (active/paused/archived), danger zone. Billing nested under it.

### Billing — `/workspace/[id]/settings/billing` (admin) — PARTIALLY IMPLEMENTED
Purpose: plan display, Paymob checkout entry, cancel/reactivate. Stripe absent. See §18.

### Legacy global pages — `/content`, `/strategy` (+wizard/templates/quick-start), `/planning`, `/calendar`, `/swot`, `/media`, `/analytics`, `/plans`, `/publishing`, `/settings`, `/settings/accounts` — IMPLEMENTED
Purpose: same modules outside workspace scoping (older IA) + the only full publishing-logs UI and social-accounts UI. Both generations are live; workspace routes are the future direction.

---

## 9. Dashboard

Covered in §8 (workspace dashboard + legacy `/analytics` + admin `/admin/analytics`). Product behavior: counts and lists computed from workspace tables (content by status, scheduled items, campaigns, recent publish logs). No external data sources. Status: IMPLEMENTED for operational overview; PARTIALLY for "insights" (no trends, reach, or AI commentary verified).

---

## 10. Strategy

- **Creation:** blank, quick-start, and multi-step wizard (`/strategy/wizard`) capturing brand, audience, goals, pillars, voice. Status: IMPLEMENTED.
- **Brand information:** sidebar meta (brand name, industry, audience, persona, pains, goals, campaign, logo). Status: IMPLEMENTED.
- **Goals / audience / pillars / voice:** stored on strategy/meta JSON and reused by AI assistant context. Status: IMPLEMENTED.
- **SWOT:** full board (categories, priorities, tags, notes, ordering, export, insights, generate-strategy). Status: IMPLEMENTED.
- **AI assistance:** in-studio panel drafting from brand context; provider pluggable with mock fallback; daily quotas by plan. Status: PARTIALLY IMPLEMENTED (works; quota counting heuristic — §16).
- **Templates:** 13-category system gallery + favorites. Status: IMPLEMENTED.
- **Sharing:** revocable public links (`/share/strategy/[slug]`), versions, comments. Status: IMPLEMENTED.
- **Strategy → Content link:** conceptual (pillars/campaign names reused in planning/content; `generateStrategyFromSwot`); no hard relational enforcement verified — PARTIALLY IMPLEMENTED.

---

## 11. Content Management

- **What Content is:** a post intent (title, caption, target platform + multi-platform JSON, media URLs, campaign, assignee/reviewer, schedule timestamps). Model: `Content`.
- **Creation:** `/content/new` with 6 platform live previews (instagram, facebook, linkedin, tiktok, x, threads). Status: IMPLEMENTED.
- **Statuses:** `draft → in_review → changes_requested → approved → ready`, plus `scheduled → published` for the publish lane. Transition-guarded server-side. Status: IMPLEMENTED.
- **Review/approval:** submit-for-review, reviewer assignment, approve/request-changes with notes, version history, comments, share links. Managers review; employees work assigned items. Status: IMPLEMENTED.
- **Scheduling:** `plannedAt` (intent) vs `scheduledAt` (queue due) vs `publishedAt`; past-date guard; queue consumes due `scheduled` rows. Status: IMPLEMENTED.
- **Platform variants:** `platform` (single, drives publishing) + `platforms` JSON (multi intent, editor-level). True per-platform overrides (caption/media/privacy) do **not** exist — PARTIALLY IMPLEMENTED, and the queue publishes only the single `platform`.
- **Content ↔ Calendar:** scheduled content renders as calendar events; event drop reschedules. Status: IMPLEMENTED.

---

## 12. Calendar & Planning

- **Views:** month/week/day (FullCalendar), mini-month navigator, type filters, holiday selector, search, event popovers, right detail panel, quick-create. Status: IMPLEMENTED.
- **Scheduled content:** content + tasks + planning items + custom/meeting events + holidays + campaigns merged by `getCalendarEvents`. Campaign/strategy/holiday entries are read-only. Status: IMPLEMENTED.
- **Drag/drop:** event drag-resize/drop reschedules (calendar-manageable roles). Status: IMPLEMENTED.
- **Planning docs:** spreadsheet grid (week, date, platform incl. youtube/email/blog, content type, topic, goal, pillar, campaign, CTA, status, notes), templates, share modal + public view with month/week/agenda/day. Status: IMPLEMENTED.
- **Scheduling workflow:** plan row → create content (`campaign_id: null` default — link is manual) → approve → set `scheduledAt` → queue publishes. PARTIALLY (linkage is conventional, not enforced).

---

## 13. Social Media Integrations

| Platform | Connection | Publishing | Status |
|---|---|---|---|
| Facebook Pages | OAuth code → long-lived user → per-Page tokens; `/me/accounts` discovery | `/{page-id}/feed·photos·videos` | PARTIALLY IMPLEMENTED — works technically; no asset picker (auto-connects all Pages); scope family needs validation; **blocked by App Review for SaaS use** |
| Instagram | Same Meta OAuth; IG resolved via `{page}/instagram_business_account` | 2-step container → `media_publish`, media required | PARTIALLY IMPLEMENTED — same caveats + **professional account + linked Page required; personal unsupported; PPA/2FA can fail publishes** |
| TikTok | Login Kit + `video.upload`/`video.publish` scopes | Direct-post/inbox video (+ photo endpoint unmodeled) | PARTIALLY IMPLEMENTED — **unaudited = private-only; `PULL_FROM_URL` needs verified domain** |
| X | OAuth 2.0 + PKCE, `tweet.*` + `offline.access` | `POST /2/tweets` (text path verified; media path not verified) | PARTIALLY IMPLEMENTED — **2026 pay-per-use billing (~$0.015/post, ~$0.20 with URL); app must be funded/production or 403** |
| LinkedIn / YouTube / Threads | none found | none (previews only) | MISSING as integrations (editor previews exist) |

Conceptual token handling: AES-256-GCM encrypted at rest, server-side only, X/TikTok refresh-with-retry in queue, Meta long-lived Page tokens, revoke-on-disconnect, expiry banners. Webhook scaffolds exist for Meta/TikTok/X (verification-gated; `Not verified in current repository` whether fully operational).

---

## 14. Publishing

Pipeline: `Content(scheduled, due)` → cron (`/api/cron/run`, `/api/cron/publish`, `worker-cron/`) → Redis workspace lock (600s) → per-account groups (max 3 concurrent) → refresh-if-needed → platform client → `PublishLog(queued→publishing→published|failed)` → `Content.published` → FCM alert. Retry max 3 with exponential backoff; 7-day due window; stuck/skipped accounting; manual retry via actions; full log UI at `/publishing` (legacy). Validation blocks cross-workspace and platform-mismatched publishes. Status: IMPLEMENTED as a mechanism; PARTIALLY as a product (single-platform-per-content, no per-variant fan-out, Meta refresh path suspect for Page tokens, rotation writes not transactional — see §28).

---

## 15. Analytics

- **Exists:** publishing analytics from `PublishLog` — totals (published/failed/queued/in-progress/canceled), success rate, avg time-to-publish, by-platform breakdown (4 platforms), 14-day daily series, 10 recent failures; workspace dashboard aggregates. Status: IMPLEMENTED.
- **Missing:** platform reach/engagement imports, portfolio view analytics, funnels/retention, AI insights. Status: MISSING. Analytics pages under workspace nav are hidden (routes intact).

---

## 16. AI

- **Where:** strategy assistant panel (brand-aware drafting), SWOT insights/generation, content help surfaces. Status: PARTIALLY IMPLEMENTED.
- **Context:** workspace strategy/brand fields passed to provider. Status: IMPLEMENTED (pattern-level).
- **Provider:** NaraRouter HTTP provider (`NEXT_PUBLIC_NARA_ROUTER_URL`) with automatic mock fallback when unconfigured; no direct OpenAI/Anthropic keys. Status: IMPLEMENTED.
- **Quotas:** per-plan daily AI limits, `AiUsageLog` model + logging action exist; enforcement helper exists but daily-usage computation counts edited content rows rather than usage logs — treat quota accuracy as PARTIALLY IMPLEMENTED.
- **Fallback:** mock provider returns canned responses — IMPLEMENTED.

---

## 17. Team & Permissions

- **Roles:** `admin > manager > employee` with 18-capability matrix (`workspace:create/manage/settings`, member invite/remove tiers, tasks/content create/review/update scopes, media upload, analytics view, calendar manage). Legacy owner/editor/viewer auto-migrate. Status: IMPLEMENTED.
- **Invitations:** token-based, `inviteUrl` + `/accept-invite`; `invitedBy/invitedAt/acceptedAt` tracked; `sentByEmail: false` — **no SMTP delivery verified; link must be shared manually.** Status: PARTIALLY IMPLEMENTED.
- **Isolation:** membership + module-minimum checks on routes and actions; task assignment governs responsibility, never page access (explicit design rule in `navigation.ts`). Status: IMPLEMENTED.
- **Social-connect authorization gap:** Meta callback checks workspace ownership (`ownerId`) rather than member role — inconsistent with the capability model. Noted in §28.

---

## 18. Billing

- **Plans:** `free / pro / team`-shaped catalog in DB (`priceEgp`, workspace limit, posts/month, AI/day, storage MB, `hasPublishing`). Status: IMPLEMENTED.
- **Provider:** **Paymob only** (`accept.paymob.com`, HMAC-verified webhook, iframe checkout, credentials via system settings). **Stripe: MISSING** (zero references in `src/` + `package.json`).
- **Lifecycle:** subscription + payment + event ledger, trial/grace fields, cancel/reactivate, free-plan auto-provision with defaults self-heal. Status: IMPLEMENTED.
- **Gating:** workspace creation limits, monthly post limits on create/duplicate, publishing allowed flag, AI limits, upgrade modal prompts. Storage gating uses a rough heuristic (URL count × ~2MB) — PARTIALLY IMPLEMENTED.
- **Limits (documented intent):** free 1 workspace / 30 posts / no publishing; pro 5 / 500 / publishing; team 25 / 5K. Enforced server-side where implemented.

---

## 19. Portfolio System

### 19.1 Portfolio Overview
The portfolio turns delivered work into a public, bilingual freelancer/agency site. It is the product's showcase and acquisition loop: workspace work → (manual pick via Workspace Picker) → project case studies → public URL shared with prospects. It belongs to the **user**, not any workspace. Status: IMPLEMENTED core, PARTIAL product.

### 19.2 Profile
`UserProfile` (username, headline, bio, avatar, appearance/theme JSON, contact links incl. WhatsApp, `localized{en,ar}`, default language) + `ProfilePage(slug, isPublished)` + `PageSection`s. Private editing in builder; public rendering from published pages only. Username uniqueness enforced; missing profile → 404.

### 19.3 Profile Builder (`/profile/builder`)
Split-pane: left editor (forms, section manager, project manager, theme settings, workspace picker modal), right live preview (same `ClassicTemplate` as public). Capabilities verified: section reorder (dnd-kit) + visibility toggles; theme (primary/border/outline colors, light/dark backgrounds + text, font family incl. Inter/Poppins/Raleway-class choices, logo upload, color mode, default language, action buttons); localized EN/AR side-by-side inputs; WhatsApp number + toggle; save/publish with draft-vs-published states. Responsive editor; no multi-user editing. Status: IMPLEMENTED.

### 19.4 Portfolio Sections
Supported: **Hero, About, Experience, Services, Skills, Projects, Footer** (created as defaults; `contact` legacy type migrated/filtered out — footer carries contact links). Each: title/body/items localized, visibility flag, order index, theme-driven rendering. Display: single-column classic layout, section anchor nav, dark/light aware. Status: IMPLEMENTED (within one template).

### 19.5 Projects
`ProjectPage` (title, slug, description, cover, tags, visibility, order, display mode grid/list, back-button flag, external-link vs linked-page) + `ProjectItem` blocks (text/image/gallery/link/workspace-asset embeds). CRUD in builder with ordering; detail pages at `/u/[username]/projects/[slug]`. Status: IMPLEMENTED.

### 19.6 Public Portfolio
URLs: `/u/[username]`, `/u/[username]/projects/[slug]`, plus `{username}.base-domain` subdomain rewrite. Visitors see published sections + projects, language toggle (EN/AR + RTL), WhatsApp float, anchor nav. SEO: per-page `generateMetadata` from bio/projects. Sharing: plain URL copy (no share-intent UI verified). Contact: links/WhatsApp only — **no working form**. Status: PARTIALLY IMPLEMENTED.

### 19.7 Portfolio Publishing
Builder save → draft; explicit publish toggles per page/project; unpublish hides from public (404 if home unpublished). No staging preview link separate from builder preview; no scheduled publishing. Status: IMPLEMENTED (basic).

### 19.8 Portfolio UX
Classic single template, mobile-responsive, bilingual toggle, theme-consistent cards/buttons, back navigation on project pages. No template gallery, no custom CSS, no password-protected pages. Status: IMPLEMENTED within scope.

---

## 20. Authentication & Account Management

- **Register/Login/Logout:** e-mail + password (bcrypt cost 12), opaque `session_token` cookie (httpOnly, Lax, 7-day), server session table. Status: IMPLEMENTED.
- **JWT:** `jose` HS256 helpers exist but web flow uses opaque sessions (JWT reserved/API-only). Status: BACKEND ONLY.
- **Password reset:** token model (1h, single-use), request + update pages, anti-enumeration dummy for unknown e-mails; **delivery mechanism not verified in repo (no mailer call found).** Status: PARTIALLY IMPLEMENTED.
- **E-mail verification:** token helpers + `emailVerified` flag + page exist; **signup does not create/send a token.** Status: PARTIALLY IMPLEMENTED (helpers unwired).
- **Social login:** none (Meta/TikTok/X integrations are publishing OAuth, not login). Status: MISSING.
- **Invites/owner bootstrap:** `/accept-invite`, `/owner` setup page. Status: IMPLEMENTED.
- **Security UX:** hashed passwords, session revoke on logout, reset-token expiry, workspace membership gates. 2FA: MISSING.

---

## 21. Settings

- **Global `/settings`:** account-level (profile, language, back-to-workspaces). Status: IMPLEMENTED.
- **`/settings/accounts`:** connected social accounts list with per-platform connect URLs, status/expiry labels, disconnect. Status: IMPLEMENTED (global view; workspace scoping issues noted in §28).
- **Workspace settings:** profile/status/members entry points (admin). Status: IMPLEMENTED.
- **Billing settings:** plan + Paymob actions (admin). Status: PARTIALLY IMPLEMENTED.
- **Admin `/admin/settings`:** platform-level configuration incl. payment credentials. Status: IMPLEMENTED.
- **Notification settings page:** none found — FCM is automatic where configured. MISSING.

---

## 22. Major Data Entities

- **User:** account + credentials + portfolio ownership + subscription. Relates to everything.
- **Workspace / WorkspaceMember:** client container + membership with role/invite lifecycle. Core isolation boundary.
- **Strategy (+Template/Share/Comment/Version):** brand playbook per workspace.
- **SwotCard:** structured analysis feeding strategy.
- **PlanningDocument / PlanningItem (+Share):** monthly plan grid per workspace.
- **Content (+Share/Comment/Version):** post intent with workflow + schedule; **ContentItem/ContentLibrary:** reusable units.
- **CalendarEvent:** explicit events merged with generated ones at read time.
- **Task:** team work with assignment + status.
- **Campaign / Lead:** grouping + captured contacts — models without dedicated UI (BACKEND ONLY).
- **ConnectedAccount / PublishLog:** social grants + per-attempt publish ledger.
- **Media / MediaFile:** Cloudinary rows + upload log (incl. user-level avatars/docs).
- **Plan / Subscription / SubscriptionEvent / Payment:** EGP billing lifecycle (Paymob).
- **UserProfile / ProfilePage / PageSection / ProjectPage / ProjectItem / Testimonial / Service:** user-level portfolio graph.
- **SharedLink / StrategyShare / ContentShare / PlanningShare:** no-login client sharing.
- **Referral:** invite tracking (BACKEND ONLY — no rewards UI found).
- **AiUsageLog / AdminAuditLog / FcmToken / SystemSetting / Sessions & tokens:** platform plumbing.

---

## 23. End-to-End User Journeys

1. **New user:** land → register → session → workspace directory → create workspace (plan-gated). No onboarding tour verified. IMPLEMENTED (minus onboarding).
2. **Create workspace:** name/brand → directory card → open shell. IMPLEMENTED.
3. **Create strategy:** wizard/quick-start/template → meta sidebar → AI draft → save/version → share link. IMPLEMENTED.
4. **Create content:** new → platform preview → media → assignee → save draft. IMPLEMENTED.
5. **Review:** submit → manager notified (in-app/FCM where configured) → approve/changes with notes → ready. IMPLEMENTED (e-mail notifications not verified).
6. **Schedule/publish:** set `scheduledAt` → cron → queue → platform → log + FCM; failures show error + retry. IMPLEMENTED (platform-gated).
7. **Connect social:** settings/accounts or publishing → connect → platform grant → discovery → stored (auto, no picker) → status labels. PARTIALLY (no picker; approval-gated).
8. **Build portfolio:** builder → sections/theme/localization → workspace picker embeds → save draft. IMPLEMENTED.
9. **Publish portfolio:** publish toggles → live `/u/[username]` → share URL. IMPLEMENTED (no custom domain).
10. **Multi-workspace:** switch via directory; per-workspace strategy/content/calendar/team/social. IMPLEMENTED (subject to §28 isolation bug).

---

## 24. Multi-Workspace Workflow

```text
Agency
├── Client A workspace: strategy A · plan A · content A · calendar A · FB Page A + IG A · team subset A
├── Client B workspace: strategy B · plan B · content B · calendar B · TikTok B · team subset B
└── Owner portfolio (user-level): case studies from A + B via picker → /u/agency
```

Each workspace genuinely holds its own strategy/content/calendar/team/social/analytics objects in the repo. Caveats: social uniqueness is global (same asset in two workspaces collides), members are per-workspace, billing is per-user with optional workspace link, and portfolio is global to the user (cannot scope a portfolio per workspace).

---

## 25. MarketOS vs Canva

- **Canva primarily solves:** fast visual design (templates, drag-drop graphics, brand kits, photo/video editing) for anyone.
- **MarketOS primarily solves:** marketing *operations* — client workspaces, strategy/SWOT/planning, approval workflows, scheduled multi-platform publishing with logs, client share links, publishing analytics, portfolio proof-of-work.
- **Canva stronger:** design depth, template breadth, editing tools, ecosystem/integrations, docs-to-design speed.
- **MarketOS stronger:** workspace-per-client isolation, strategy→content traceability, review/approval with roles, calendar-merged operations view, scheduled auto-publishing with retry/logs, bilingual EN/AR operations + portfolio, no-login client sharing, Paymob/EGP billing.
- **Overlap:** content creation basics, calendar/scheduling views, templates (strategy vs design), media libraries, team collaboration.
- **Use both:** design in Canva → upload to MarketOS Files → attach to content → approve → schedule → publish → analyze → showcase in portfolio. The repo supports this flow (Files + media URLs + previews).

---

## 26. Product Differentiation

- **One-sentence:** The bilingual, workspace-per-client marketing OS that runs strategy-to-published-post — with the portfolio built in.
- **Short description:** MarketOS gives freelancers and small agencies a workspace for every brand: strategy studio, SWOT, monthly plans, review-driven content, calendar, scheduled publishing to 4 networks, client share links, and a public portfolio fed by real work.
- **Core value:** zero-friction work→publish→proof loop inside one data model, in Arabic and English, priced in EGP.
- **Primary users:** MENA freelancers, social media managers, 2–10-person agencies.
- **Secondary:** creators, SMB brand managers, consultants.
- **Top 5 strengths:** (1) workspace-per-client operations model; (2) review/approval workflow with versions; (3) real scheduled-publishing queue with logs/retries; (4) no-login client sharing across 6 surfaces; (5) bilingual portfolio fed by workspace assets.
- **Top 5 weaknesses:** (1) platform-approval gates unpassed (Meta/TikTok/X); (2) single portfolio template, no domains/analytics/contact; (3) analytics = own logs only; (4) Paymob-only billing, no Stripe, fragile storage/AI metering; (5) dual legacy+workspace IA + hidden analytics + unwired e-mail verification.
- **Most defensible:** workspace-scoped operations graph + publishing ledger + share-link layer combined with MENA localization and EGP billing — none of the scheduling-only competitors cover strategy-to-proof in one model.

---

## 27. Current Implementation Status

| Feature | Status | Evidence | Notes |
|---|---|---|---|
| Workspaces + directory | IMPLEMENTED | `workspace/page.tsx`, `create/page.tsx`, `WorkspaceManager.tsx` | Plan-gated creation |
| Dashboard | IMPLEMENTED | `[id]/dashboard/page.tsx`, `actions/dashboard.ts`, `Dashboard*.tsx` | Operational counts |
| Strategy studio/wizard/templates | IMPLEMENTED | `strategy/*` routes, `StrategyStudio.tsx`, `strategy-templates.ts` | 13 template categories |
| SWOT board | IMPLEMENTED | `swot/*`, `actions/swot.ts`, `SwotBoard.tsx` | Incl. generate-from-SWOT |
| Planning docs | IMPLEMENTED | `planning/*`, `PlanningSheet.tsx`, `planning-templates.ts` | 9 platform columns |
| Content + review workflow | IMPLEMENTED | `content/*`, `content-workflow.ts`, `workflow.ts`, `PostStudio.tsx` | 5 review states + schedule |
| Content library | IMPLEMENTED | `library/page.tsx`, `actions/content-library.ts` | Reusable items |
| Calendar | IMPLEMENTED | `CalendarView.tsx`, `actions/calendar.ts` | FullCalendar, DnD |
| Tasks | IMPLEMENTED | `tasks/page.tsx`, `TasksPage.tsx` (list+board+drag) | Assignment-scoped |
| Files/media | IMPLEMENTED | `media/page.tsx`, `actions/media.ts`, `upload/route.ts` | Cloudinary + local |
| Social OAuth (4) | PARTIALLY IMPLEMENTED | `lib/meta·tiktok·x/*`, `api/auth/*/callback` | No picker; approval-gated |
| Publishing queue | IMPLEMENTED | `publishing/queue.ts`, `api/cron/*`, `worker-cron/` | Redis lock, retry×3 |
| Publish logs UI | IMPLEMENTED | `(dashboard)/publishing/*`, `PublishingClient.tsx` | Legacy route only |
| Analytics | PARTIALLY IMPLEMENTED | `actions/analytics.ts`, analytics pages | Own logs only; nav-hidden |
| AI | PARTIALLY IMPLEMENTED | `lib/ai/*`, `AiAssistantPanel.tsx`, `actions/ai-usage.ts` | Mock fallback; quota heuristic |
| Team/RBAC/invites | PARTIALLY IMPLEMENTED | `types/roles.ts`, `permissions.ts`, `actions/members.ts` | Link-only invites, no SMTP |
| Billing/Paymob | PARTIALLY IMPLEMENTED | `payments/paymob.ts`, `api/payments/*`, `actions/billing.ts` | No Stripe |
| Portfolio builder+public | PARTIALLY IMPLEMENTED | `profile/builder/*`, `ClassicTemplate.tsx`, `u/[username]/*` | 1 template; no domains/analytics/form |
| Public share links | IMPLEMENTED | `share/*` (6 surfaces), `*-shares.ts` actions | No-login access |
| Auth/sessions/reset | PARTIALLY IMPLEMENTED | `lib/auth.ts`, `actions/auth.ts`, auth pages | Reset delivery + verify-wiring unverified |
| Admin panel | IMPLEMENTED | `(admin)/admin/*` + `admin/api/*` | Users, revenue, audit, settings |
| FCM notifications | PARTIALLY IMPLEMENTED | `lib/fcm.ts`, `api/fcm`, `useFCM.ts` | Legacy endpoint; key config caveat |
| i18n EN/AR + RTL | IMPLEMENTED | `I18nProvider.tsx`, `i18n/*`, `LanguageToggle.tsx` | Default `ar` |
| Campaigns/Leads | BACKEND ONLY | `campaign.ts` actions, schema models | No dedicated pages |
| Referrals | BACKEND ONLY | `actions/referrals.ts`, schema model | No rewards UI |
| Marketing site | IMPLEMENTED | `page.tsx`, `Features.tsx`, `mockups.tsx` | Contact form stubbed (UI ONLY) |
| LinkedIn/YT/Threads publish | MISSING | previews only, no `lib/*` provider | Editor-only |
| Stripe | MISSING | zero refs in `src/` + `package.json` | Paymob-only |
| Custom domains | MISSING | no model/route/middleware support | Hardcoded path URLs |
| Portfolio analytics | MISSING | no view tables | — |
| Native mobile | MISSING | web-responsive only | Explicit non-goal |

---

## 28. Product Gaps

### Critical (blocks core value / launch)
- Platform approvals unpassed: Meta App Review + verification, TikTok scope approval + public-visibility audit, X production/pay-per-use funding. Without these, multi-client publishing is not a shippable SaaS.
- `ConnectedAccount @@unique([platform, accountId])` is global: same asset in two workspaces collides and the Meta callback upsert keeps the old workspace — cross-client data risk. Needs per-workspace uniqueness + explicit transfer.
- Meta callback auto-connects ALL Pages with no asset picker — breaks Workspace = Client.
- No asset picker anywhere; queue publishes via first-match account per platform.

### High (major missing capability)
- Single-platform-per-content: `platforms` JSON unenforced; no per-platform variants (caption/media/privacy), X link-cost, TikTok privacy options.
- Analytics measures MarketOS logs only — no reach/engagement, no portfolio views.
- Paymob-only billing (no Stripe), fragile storage metering, AI quota miscount (content edits vs usage log).
- Portfolio: one template, no custom domains, no contact form backend, no analytics.
- Invites link-only (no e-mail delivery verified); password-reset delivery and signup-verification wiring unverified.

### Medium (important, not blocking)
- Dual IA (legacy global + workspace routes) with analytics hidden from sidebar; generic `[module]` fallback route risks shadowing.
- Meta scope family mixes FB-Login and IG-Login permission names + missing `publish_video`; Page-token expiry stored from user-token lifetime.
- Social-callback authorization checks owner-only, bypassing manager/employee capability model.
- FCM on legacy endpoint; client Firebase config committed; no notification settings UI.
- Stale marketing/privacy copy (mentions providers not used for login).

### Low (polish / future)
- No onboarding tour/checklist; no template gallery beyond classic; no staging/scheduled portfolio publishes; no comment/DM management; no white-label reports; no public API.

---

## 29. Recommended Product Priorities

1. **P0 — Launch gates:** Meta App Review submission; TikTok approvals + audit + verified domain decision; X funding/flag decision. Nothing else matters until Meta passes.
2. **P0 — Workspace safety:** per-workspace account uniqueness, mandatory asset picker, explicit account-per-content, owner-only → capability-based connect checks.
3. **P1 — Publish correctness:** scope-family fix, Page-token lifetime handling, per-platform draft validation, variant model (at least overrides), X cost surfacing.
4. **P1 — Money:** Stripe for non-EGP, storage metering by bytes, AI quota from usage log, invite/reset e-mail delivery decision (add provider or remove claims).
5. **P2 — Proof loop:** portfolio template #2–3, contact-form → Lead, view analytics, custom-domain spike.
6. **P2 — IA cleanup:** retire or redirect legacy global routes, restore analytics nav, remove stale copy.

---

## 30. Final Product Summary

MarketOS today is a **real, working marketing-operations product**: workspaces per client, strategy + SWOT + planning, review-driven content, merged calendar, queue-based publishing to four networks with logs, team roles, Paymob billing, bilingual UI, client share links, admin console, and a genuinely usable single-template portfolio with public URLs. Its distance from "shippable SaaS" is not missing modules but **launch hardening**: platform approvals, workspace-scoped social identity, per-platform publish correctness, billing breadth, and portfolio growth features. Fix §28-Critical, then High, in the §29 order — everything else is polish.

---

## Repository Evidence

- **Routes/layouts/middleware:** `src/app/layout.tsx`, `src/app/(auth)/layout.tsx`, `src/app/(dashboard)/layout.tsx`, `src/app/(admin)/admin/layout.tsx`, `src/app/workspace/layout.tsx`, `src/app/workspace/[id]/layout.tsx`, `src/app/settings/layout.tsx`, `src/middleware.ts`, 69× `page.tsx`, 24× `route.ts` (see §7 map).
- **Navigation/RBAC:** `src/lib/navigation.ts`, `src/lib/workspace-paths.ts`, `src/lib/workspace-modules.ts`, `src/types/roles.ts`, `src/lib/permissions.ts`, `src/lib/actions/members.ts`, `src/lib/auth.ts`, `src/lib/actions/auth.ts`.
- **Workspace pages:** `src/app/workspace/[id]/{dashboard,tasks,content,library,media,swot,strategy,planning,calendar,analytics,members,settings}/page.tsx`, `src/app/workspace/WorkspaceManager.tsx`, `src/components/dashboard/Dashboard*.tsx`, `src/components/tasks/TasksPage.tsx`, `src/components/library/ContentLibraryManager.tsx`, `src/components/CalendarView.tsx`, `src/lib/actions/{dashboard,calendar}.ts`.
- **Content:** `src/lib/actions/{content,content-workflow,content-library}.ts`, `src/lib/content/workflow.ts`, `src/components/post-studio/*` (+`previews/*`), `src/components/content-library/*`, `prisma` `Content/ContentItem/ContentShare/ContentComment/ContentVersion`.
- **Strategy/SWOT/planning/sharing:** `src/components/strategy-studio/*`, `src/components/swot/*`, `src/components/planning/*`, `src/lib/{strategy-templates,planning-templates}.ts`, `src/lib/actions/{strategy,strategy-shares,strategy-templates,strategy-comments,swot,planning,planning-documents,shared-links,content-shares}.ts`, `src/app/share/*`.
- **Social/publishing:** `src/lib/{meta,tiktok,x}/*`, `src/lib/publishing/{queue,validation}.ts`, `src/lib/actions/publishing.ts`, `src/app/api/auth/{meta,tiktok,x}/*`, `src/app/api/webhooks/{meta,tiktok,x}/route.ts`, `src/app/api/cron/*`, `worker-cron/`, `src/app/(dashboard)/publishing/*`, `src/app/settings/accounts/*`, `prisma` `ConnectedAccount/PublishLog`.
- **Analytics:** `src/lib/actions/analytics.ts`, `src/app/(dashboard)/analytics/page.tsx`, `src/app/workspace/[id]/analytics/page.tsx`.
- **AI:** `src/lib/ai/{nara,service,mock,types}.ts`, `src/lib/actions/{ai-usage,billing}.ts`, `src/components/strategy-studio/AiAssistantPanel.tsx`.
- **Billing:** `src/lib/payments/{paymob,types}.ts`, `src/app/api/payments/*`, `src/lib/actions/{billing,subscriptions}.ts`, `src/app/(dashboard)/plans/page.tsx`, `src/app/workspace/[id]/settings/billing/page.tsx`, `prisma` `Plan/Subscription*/Payment/Lead`.
- **Portfolio:** `src/app/profile/builder/*` (`BuilderClient, SectionManager, ProjectManager, ThemeSettings, LivePreview, WorkspacePickerModal`), `src/components/portfolio/templates/ClassicTemplate.tsx`, `src/app/u/[username]/*`, `src/lib/actions/portfolio.ts`, `src/lib/portfolio.ts`, `prisma` `UserProfile/ProfilePage/PageSection/ProjectPage/ProjectItem/Testimonial/Service`.
- **Auth/settings/admin/notify/i18n:** `src/app/(auth)/*`, `src/app/{verify-email,update-password,accept-invite,owner,auth/callback}/page.tsx`, `src/app/settings/*`, `src/app/(admin)/admin/*`, `src/lib/{crypto,fcm,firebase,redis,upload,cloudinary}.ts`, `src/app/api/{fcm,upload,me,health}/route.ts`, `src/components/{I18nProvider,FcmInitializer,marketing/LanguageToggle}.tsx`, `src/lib/i18n/*`.
- **Specs/config:** `package.json`, `prisma/schema.prisma`, `docs/PRD.md`, `docs/PRD-BUSINESS.md`, `docs/PRD-skills-prd.md`, `docs/SOCIAL-ACCOUNTS-AUDIT.md`, `AGENTS.md`.
