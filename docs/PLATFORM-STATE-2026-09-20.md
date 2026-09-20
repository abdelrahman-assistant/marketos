# Platform State — 2026-09-20

> Generated from a full codebase scan after the Phase 2 AI/publishing/analytics cleanup
> (migration `20260920202605_remove_ai_publishing_analytics` applied).
> Stack: Next.js 16 (App Router) + React 19 + Tailwind v4 + Prisma 5 + PostgreSQL.
> Bilingual AR (default, RTL) / EN. Light + dark mode via `next-themes`.

---

## 1. Platform Identity

- **Product name:** PortfolioHub (dynamic via `platform.name` system setting, defaults to `PortfolioHub`)
- **Positioning:** Professional portfolio + client work organization in one subscription —
  "بورتفوليوك الاحترافي + تنظيم شغلك — في اشتراك واحد"
- **Target user:** Egyptian / MENA freelancer (content writer, designer, marketer) managing
  multiple clients, plus small agencies and marketing teams
- **Tagline:** "منصة البورتفوليو وتنظيم الشغل للفريلانسر المصري"

---

## 2. Active Pages & Routes

### Marketing Site
| Route | Description |
|---|---|
| `/` | Marketing homepage (server-rendered for logged-out users; logged-in users redirect to `/workspace`) |
| `/contact` | Contact page with contact form |
| `/terms`, `/privacy`, `/data-deletion` | Legal / compliance pages |

### Auth
| Route | Description |
|---|---|
| `/login` | Email + password sign-in |
| `/register` | Account creation (supports `?ref=` referral and `?redirect=`) |
| `/reset-password` | Password reset request |
| `/update-password` | Set a new password (from reset link) |
| `/verify-email` | Email verification landing |
| `/accept-invite` | Accept workspace team invitation via token |
| `/auth/callback` | OAuth callback handler |
| `/owner` | Owner bootstrap / first-admin flow |

### App — Workspace (`/workspace`)
| Route | Description |
|---|---|
| `/workspace` | Workspace directory (grid/list, create, filter, search) |
| `/workspace/create` | Create-workspace form |
| `/workspace/[id]` | Workspace home (redirects into dashboard) |
| `/workspace/[id]/dashboard` | Daily overview: metrics, progress, upcoming, activity |
| `/workspace/[id]/content` (+ `/new`, `/[contentId]`) | Content studio: write, assign, review/approve, schedule |
| `/workspace/[id]/library` | Reusable content-item library |
| `/workspace/[id]/media` | Cloudinary-backed media + document library |
| `/workspace/[id]/strategy` (+ `/templates`, `/[strategyId]`) | Brand strategy studio (editor, versions, comments, sharing) |
| `/workspace/[id]/swot` | SWOT board (drag-and-drop cards, priorities, insights, export, share) |
| `/workspace/[id]/planning` (+ `/[planDocId]`) | Spreadsheet-style monthly planning docs |
| `/workspace/[id]/calendar` | Unified month/week/day calendar (content + tasks + plans + events + holidays) |
| `/workspace/[id]/tasks` | Team task tracking (list + board views) |
| `/workspace/[id]/members` | Team invites (link-based), roles, removal (manager+) |
| `/workspace/[id]/settings` | Workspace profile/status, danger zone (admin) |
| `/workspace/[id]/settings/billing` | Plan display, Paymob checkout entry, cancel/reactivate (admin) |
| `/workspace/[id]/[module]` | Fallback shell for deferred modules |

### Legacy global App routes (`/(dashboard)` — older IA, still live)
`/calendar` · `/content` (+`/new`, `/[id]`) · `/strategy` (+`wizard`, `templates`, `[id]`, `quick-start`) · `/planning` (+`[id]`) · `/swot` · `/media` · `/plans` · `/settings` (+`/accounts`) — same modules outside workspace scoping, plus the only full social-accounts UI shell (now disconnected, accounts feature removed).

### Portfolio (public + builder)
| Route | Description |
|---|---|
| `/profile/builder` | Private portfolio builder (profile, pages, sections, projects) |
| `/profile/builder/analytics` | Portfolio visitor analytics (views only) |
| `/u/[username]` | Public bilingual portfolio |
| `/u/[username]/projects/[slug]` | Public project case-study page |

### Admin (`/(admin)/admin` — platform admin only)
`/admin` (overview) · `/admin/analytics` (users, revenue, plans) · `/admin/audit` ·
`/admin/revenue` · `/admin/settings` (plans CRUD, system settings) · `/admin/workspaces`

### Share (no-login public links)
| Route | Description |
|---|---|
| `/share/swot/[slug]` | Read-only SWOT board (+ conversion footer) |
| `/share/strategy/[slug]` | Read-only strategy doc (tabs, versions) |
| `/share/planning/[slug]` | Read-only planning sheet |
| `/share/calendar/[slug]`, `/share/[slug]` | Read-only content calendar (month/week/agenda/day) |
| `/share/content/[publicId]` | Read-only single post with previews |
| `/share/file/[shareToken]` | Read-only shared file (preview + download) |
| All share pages | Unified `SharePageLayout` shell: branded navbar (copy-link, lang, theme, register CTA), hero header, conversion footer |

### API — see §4.

---

## 3. Active Database Models

| Model | Purpose | Key fields |
|---|---|---|
| `User` | Account + credentials | email, passwordHash, displayName, isAdmin, emailVerified |
| `Profile` | Extended user profile | displayName, avatarUrl, bio, phone |
| `Session` | Login sessions | token, expiresAt |
| `PasswordResetToken` / `EmailVerificationToken` | Auth flows | token, expiresAt |
| `Workspace` | One client/brand space | name, logo, themeColor, status timestamps |
| `WorkspaceMember` | Memberships + roles | admin / manager / employee, acceptedAt |
| `Content` | Post intent (title, caption, platforms JSON, media, campaign, assignee/reviewer, planned/scheduled/published timestamps) | status (`draft → in_review → changes_requested → approved → ready`), versions, comments, shares |
| `ContentShare` / `ContentComment` / `ContentVersion` | Public links, review discussion, edit history | — |
| `ContentItem` | Reusable library items | type, status, source (`library` / `legacy_post`) |
| `Strategy` (+`Version`, `Template`, `Share`, `Comment`) | Brand strategy docs, gallery, public links, discussion | content JSON, status, pillars/audience/voice |
| `SwotCard` | SWOT board cards | category, priority, tags, notes, order |
| `PlanningDocument` / `PlanningItem` / `PlanningShare` | Monthly planning spreadsheets + public links | week/date/platform/topic/goal/pillar/campaign/CTA/status |
| `CalendarEvent` | Custom/meeting calendar entries | — |
| `Task` | Team tasks | status, assignee, due date |
| `Campaign` / `Lead` | Campaign grouping + captured leads | — |
| `Media` / `MediaFile` | Cloudinary media + document uploads | url, mimeType, sizeBytes, share tokens |
| `Plan` | Plan catalog | priceEgp, priceEgpAnnual, workspaceLimit, postsPerMonth, storageMb, trialDays |
| `Subscription` / `SubscriptionEvent` / `Payment` | Paymob billing lifecycle | status, provider ids, amountEgp |
| `FcmToken` | Push notification device tokens | kept for future task/review/billing alerts (no active senders yet) |
| `SystemSetting` | Platform config (name, Paymob keys, flags) | key/value store |
| `AdminAuditLog` / `AdminUserNote` | Admin oversight trail | — |
| `Referral` | Referral tracking (`?ref=`) | — |
| `SharedLink` | Generic no-login share links | slug, resource ref |
| Portfolio: `UserProfile`, `ProfilePage`, `PageSection`, `ProjectPage`, `ProjectItem`, `Testimonial`, `Service`, `PortfolioViewEvent` | Public portfolio system + visitor analytics | — |

**Removed 2026-09-20:** `ConnectedAccount`, `PublishLog`, `AiUsageLog` tables;
`Plan.aiGenerationsPerDay`, `Plan.hasPublishing` columns.

---

## 4. Active API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Health check → 200 |
| `/api/me` | GET | Current session user (401 unauthenticated) |
| `/api/upload` | POST / DELETE | Media upload + delete (Cloudinary) |
| `/api/payments/create` | POST | Start Paymob checkout |
| `/api/payments/webhook` | POST | Paymob payment callbacks |
| `/api/public-content` | POST | Date-range content feed for public calendar shares |
| `/api/portfolio/track` | POST | Record portfolio view events |
| `/api/cron/check-expired` | GET | Downgrade expired/canceled subscriptions, expire trials |
| `/api/fcm` | POST | Register device push tokens |

**Removed 2026-09-20:** `/api/auth/{meta,tiktok,x}(/callback)`, `/api/webhooks/{meta,tiktok,x}`,
`/api/cron/{run,publish,post-reminder}` → all 404.

---

## 5. Active Features (by surface)

- **Portfolio Builder:** profile/pages/sections/projects builder, bilingual public portfolio + case-study pages, visitor analytics (views only), WhatsApp contact CTA, public share preview
- **Workspaces:** per-client isolated spaces (content, strategy, calendar, tasks, media, members, settings), directory with search/filter, roles (admin/manager/employee), invite links
- **Content Studio:** rich editor, 6-platform live previews, hashtag suggestions, assignment, review/approve/request-changes workflow, versions, comments, scheduling fields, share links
- **Calendar:** month/week/day views, drag-drop reschedule, filters, holidays, quick-create, post drawer, merged content+task+plan+event feed
- **Strategy & SWOT:** strategy studio (templates, versions, comments, public sharing), full SWOT board (priorities, tags, reorder, export, insights panel, sharing); deterministic doc assembly kept, AI generation removed
- **Planning:** spreadsheet-like monthly docs, templates, public read-only views, plan→content handoff
- **Tasks:** list + kanban, assignment, statuses mirroring content flow
- **Files:** Cloudinary media + document uploads, plan storage gating, previews, share tokens
- **Team:** invite links, role management, per-workspace membership
- **Admin Panel:** users, workspaces, revenue, platform analytics, plans CRUD, audit log, system settings
- **Auth:** email/password, verification, reset, sessions, invites, owner bootstrap
- **Billing:** Free/Pro/Team catalog, Paymob checkout + webhook, trials, grace periods, cancel/reactivate
- **FCM Notifications:** token registration + infra kept; **no active senders yet** (queue + post-reminder were the only callers)
- **Share Pages:** strategy/content/planning/calendar/SWOT/file public links under one `SharePageLayout` shell with conversion CTAs

---

## 6. Billing & Plans

| | Free | Pro |
|---|---|---|
| Price | **0 EGP** forever | **150 EGP/month** or **1,200 EGP/year** (−33%) |
| Workspaces | 3 | 10 |
| Posts / month | 30 | 500 |
| Storage | 500 MB | 10 GB |
| Publishing | Manual | Scheduled |
| Trial | — | 14 days |

(DB seed also defines an inactive `team` tier: 900 EGP, 25 workspaces, 5000 posts, 50 GB.)
Marketing page mirrors this with a monthly/annual toggle. Pro checkout goes through Paymob.

---

## 7. Known TODOs / Tech Debt

1. **FCM has no active senders** — infra kept per decision (intended for task assignment, content review, signup, and subscription-expiry alerts), but nothing calls `sendFcmNotification` today. Needs wiring to be useful.
2. **`Lead` / `Campaign` models** exist with minimal UI surface (dashboard counts, campaign string field) — confirm whether they stay scope or need UI.
3. **Legacy `/(dashboard)` IA still live** alongside `/workspace/[id]` routes (transitional dual navigation) — long-term consolidation candidate.
4. **Orphaned prod data:** `publishing_waitlist` table dropped 2026-09-20; pre-migration rows in dropped tables are unrecoverable by design.
5. **Copy audit:** a few surfaces may still reference removed concepts in prose (report if spotted); marketing mockups were de-AI'd.
6. **Docs:** `docs/` still contains historical specs for removed features (kept intentionally — docs don't ship).

---

## 8. What's intentionally NOT in scope

Never suggest adding these back without explicit product approval:

- ❌ AI features — drafting, hooks, suggestions, assistants, quotas, review summaries
- ❌ Social platform connections — Facebook, Instagram, LinkedIn, TikTok, YouTube, X, Meta (OAuth, tokens, account settings)
- ❌ Auto-publishing to any social platform + publishing queue + publish crons
- ❌ Platform/social analytics — reach, impressions, engagement, follower counts (portfolio *visitor* analytics are in scope and kept)
- ❌ Publishing waitlist + `hasPublishing` plan gate + AI plan quotas
- ❌ Tables `ConnectedAccount`, `PublishLog`, `AiUsageLog` (dropped via `20260920202605_remove_ai_publishing_analytics`)
