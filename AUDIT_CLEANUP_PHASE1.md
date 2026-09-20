# Audit Cleanup — Phase 1 Report (audit only, no deletions)

> Date: 2026-09-20 · Scope: remove AI features, social connections, auto-publishing,
> platform analytics, publishing queue, social account settings.
> Keep: Portfolio Builder (+portfolio analytics), content studio, marketing calendar,
> workspaces, admin panel, auth, share pages, settings-minus-social.

---

## 1. Dead feature files to delete

### AI (no kept importer except via the listed dead-ends)

| File path | Category | Safe to delete? | Reason |
|---|---|---|---|
| `src/lib/ai/service.ts` | AI provider router | Yes, after callers stripped | Only imported by `AiAssistantPanel`, `swot.ts`, `billing.ts` (all slated for cleanup below) |
| `src/lib/ai/nara.ts` | AI provider (Nara router) | Yes | Only imported by `ai/service.ts` |
| `src/lib/ai/mock.ts` | AI mock captions/hashtags | Yes | Only imported by `ai/service.ts` |
| `src/lib/ai/types.ts` | AI input/output types | Yes, after callers stripped | Type-imported by `billing.ts` (`AiInput`/`AiOutput`) + service files |
| `src/lib/actions/ai-usage.ts` (`logAiUsage`) | AI quota logging | Yes, after caller stripped | Only called from `billing.ts:250` inside `generateAiWithLimit` |
| `src/components/strategy-studio/AiAssistantPanel.tsx` (162 lines) | AI writing panel UI | Yes, after host stripped | Rendered only by `StrategyStudio.tsx:751-753` |
| `src/components/swot/SwotGenerateDialog.tsx` (114 lines) | AI-generate confirm dialog | Yes, after host stripped | Rendered only by `SwotBoard.tsx:414-418` |

### Social publishing (queue + connectors + OAuth + webhooks)

| File path | Category | Safe to delete? | Reason |
|---|---|---|---|
| `src/lib/publishing/queue.ts` (581 lines) | Publishing queue worker | Yes, after callers stripped | Only called by `api/cron/run`, `api/cron/publish`; sole `redis`/`crypto` consumer besides `actions/publishing` |
| `src/lib/publishing/validation.ts` (59 lines) | Account-usability + `getAccountExpiryLabel` | Yes, after callers stripped | Only imported by `actions/publishing.ts` + dead `AccountsClient` |
| `src/lib/actions/publishing.ts` (409 lines) | Connect/disconnect/publish-log actions | Yes, after callers stripped | Only consumed by dead pages (`(dashboard)/publishing`, `settings/accounts`); `publishSingleItem`/`getPublishableContent` have zero kept callers |
| `src/lib/meta/{client,oauth,accounts,publish,types,errors}.ts` (6 files) | Facebook/Instagram connector | Yes, with one relocation | Only imported by dead `actions/publishing` + OAuth/webhook routes — **except** pure helper `validateContentLength` (platform caption limits) used by **kept** `StudioEditorPanel.tsx:25,111`. Relocate that function before deleting |
| `src/lib/tiktok/{client,oauth,types,errors}.ts` (4 files) | TikTok connector | Yes | Only imported by `actions/publishing` + TikTok OAuth/webhook routes |
| `src/lib/x/{client,oauth,types,errors}.ts` (4 files) | X connector | Yes | Only imported by `actions/publishing` + X OAuth route |
| `src/app/api/auth/{meta,tiktok,x}/route.ts` + `callback/route.ts` (6 files) | OAuth entry points | Yes | Sole purpose is connecting social accounts; nothing kept links to them |
| `src/app/api/webhooks/{meta,tiktok,x}/route.ts` (3 files) | Platform webhooks | Yes | Meta = App-Review verification + publish callbacks; TikTok = publish-status callbacks; X = already a 410 stub pointing at the queue |
| `src/app/api/cron/{run,publish}/route.ts` (2 files) | Queue cron triggers | Yes | Both only call `processPublishingQueue`; `worker-cron/cron.js` (Cloudflare trigger hitting `/api/cron/run` every 10 min) goes with them |
| `worker-cron/cron.js` | Cron trigger worker | Yes | Single purpose: hit `/api/cron/run` |
| `src/app/(dashboard)/publishing/page.tsx` + `PublishingClient.tsx` | Publishing logs UI | Yes | Entire surface is publish logs + connected accounts |
| `src/app/settings/accounts/page.tsx` + `AccountsClient.tsx` | Social accounts settings | Yes | Entire surface is connect/disconnect social accounts |

### Social/platform analytics

| File path | Category | Safe to delete? | Reason |
|---|---|---|---|
| `src/lib/actions/analytics.ts` (166 lines, `getPublishingAnalytics`) | Publishing analytics queries | Yes, after callers stripped | Only consumed by the two analytics pages below |
| `src/app/workspace/[id]/analytics/page.tsx` | Workspace analytics route | Yes | Thin wrapper over `getPublishingAnalytics` + `AnalyticsClient` |
| `src/app/(dashboard)/analytics/page.tsx` + `AnalyticsClient.tsx` | Analytics dashboard UI | Yes | Renders success-rate/by-platform (FB/IG/X/TikTok)/failures — all removed-scope metrics |

### Flagged — needs decision (NOT recommended for blind deletion)

| File path | Category | Reason to pause |
|---|---|---|
| `src/lib/fcm.ts`, `src/lib/hooks/useFCM.ts`, `src/components/FcmInitializer.tsx`, `src/lib/firebase.ts`, `src/app/api/fcm/route.ts`, `public/firebase-messaging-sw.js` | Push infra | Only *current* senders are the queue + `post-reminder` cron, but push itself is generic infra (review/approval notifications later). Deleting also touches kept `DashboardShell.tsx:53` |
| `src/app/api/cron/post-reminder/route.ts` | Scheduled-post push reminders | Sends scheduled-time FCM reminders for `scheduledAt` content. Calendar scheduling is KEPT — decide if reminders stay |
| `src/app/(dashboard)/strategy/wizard/page.tsx` — "AI Review" step (~lines 16, 138-167, 455-515) | Fake-AI label | The "AI summary" is actually local string interpolation (no AI backend). Remove step vs relabel decision needed; it's wired into wizard flow |
| `src/components/post-studio/previews/*.tsx` (6 platform mock previews) | Editor previews | Previews ≠ connections; part of kept content studio. Keep recommended, but note they depict removed platforms |
| `PlatformIcon`, `PlatformSelector`, `platform-icons.tsx`, `PlatformBadge` | Platform labels/icons | Still used by **kept** calendar filters + share pages. **KEEP** |

---

## 2. Dead MD / documentation files

Recommendation: **delete nothing under docs/ in Phase 2** — docs don't ship; deleting history adds risk with no benefit. Listed for awareness only.

About removed features:
- `docs/SOCIAL-ACCOUNTS-AUDIT.md` — architecture audit of social accounts & publishing
- `docs/app-review/META-APP-REVIEW.md`, `META-PRE-FLIGHT-AUDIT.md` — Meta App Review for publishing
- `docs/implementation-roadmap/PHASE-3-PUBLISHING-ENGINE.md`, `PHASE-4-X-TWITTER-INTEGRATION.md`, `PHASE-5-TIKTOK-INTEGRATION.md` — build plans for removed integrations
- `docs/mvp-plan-v2/sprint-2-publishing/` (README/RETROSPECTIVE/tasks/qa) — publishing sprint records
- `docs/Docs/pages/Client/Publishing Center.md`, `Analytics Workspace.md` — specs for removed surfaces
- `ANALYTICS_UI_PLAN.md`, `FIXES_PLAN.md` — portfolio-analytics redesign plans (touch kept area — leave or update, don't delete blindly)

Sprint/phase dirs for kept areas (strategy, planning, payments, polish, deployment) stay.

---

## 3. Dead code inside kept files

| File | Line(s) | What to remove |
|---|---|---|
| `src/lib/actions/billing.ts` | 8-9, 206-213 (`checkAiGenerationLimit`), 250-268 (`generateAiWithLimit` + inline `logAiUsage` import) | All AI quota/generation code. `checkPublishingAllowed` gates on `plan.has_publishing` — needs product call: with publishing gone, this always-false gate should go too (flagged) |
| `src/lib/actions/swot.ts` | 8 (ai import), 338-355 (AI block in `generateStrategyFromSwot`) | Remove AI try/catch + `AI Insights` doc section. **Keep** the deterministic doc-building (headings/bullets from SWOT cards) — pure local logic |
| `src/components/strategy-studio/StrategyStudio.tsx` | 36 (import), 86 (`aiOpen` state), 607-609 (Sparkles toolbar button), 751-757 (`AiAssistantPanel` render) | AI panel wiring; rest of studio untouched |
| `src/components/swot/SwotBoard.tsx` | 17 (`generateStrategyFromSwot` import), 72-73, 157, 297-309 (`handleGenerate`), 356-364 ("Generate Strategy" primary button), 397, 414-418 (dialog), `ready` gating | Generate-from-SWOT flow (its only remaining value after AI removal is the deterministic doc — product call whether to keep a non-AI "Build draft from SWOT" or drop the button) |
| `src/components/post-studio/StudioEditorPanel.tsx` | 25, 111 | `validateContentLength` import/usage — relocate function to kept code first (see §1) |
| `src/components/post-studio/StudioPreviewPanel.tsx` | 64 | `'(Selected for publishing)'` label text only |
| `src/components/StrategyDashboard.tsx` | 78, 122 | "unlock smarter AI suggestions" copy (visible UI text) |
| `src/components/marketing/mockups.tsx` | 332, 527 | "AI Assistant" panel + "AI suggested" badge in marketing mockups |
| `src/app/layout.tsx` | 30 | Metadata description "AI-powered tools" (SEO copy) |
| `src/app/settings/SettingsClient.tsx` | 55, 57-61 (tabs array entry), 95-99 (waitlist state), 245-266 (`handleJoinWaitlist`), 847-903 (entire Publishing tab UI) | Whole Publishing tab + waitlist; `joinPublishingWaitlist` import (line 29) goes with it |
| `src/app/workspace/[id]/settings/WorkspaceSettingsClient.tsx` | ~585-605 | "Automated Publishing" plan-feature row driven by `plan.has_publishing` |
| `src/lib/actions/admin.ts` | 1017-1052 | `hasPublishing` in plan create/update inputs — only if you also drop the `Plan.hasPublishing` column (§5); admin panel otherwise untouched |
| `src/lib/mappers.ts` | `mapPublishLog` | Dead with `actions/publishing` (`mapContent` etc. stay) |
| `src/types/index.ts` | 194-218 | `ConnectedAccount`, `PublishLog` interfaces (check remaining references post-deletion) |

---

## 4. API routes to remove

| Route | What it does | Safe to delete? |
|---|---|---|
| `/api/auth/meta`, `/api/auth/meta/callback` | Facebook/Instagram OAuth connect | Yes |
| `/api/auth/tiktok`, `/api/auth/tiktok/callback` | TikTok OAuth connect | Yes |
| `/api/auth/x`, `/api/auth/x/callback` | X OAuth connect | Yes |
| `/api/webhooks/meta` | Meta App-Review verification + publish callbacks | Yes |
| `/api/webhooks/tiktok` | TikTok publish-status callbacks | Yes |
| `/api/webhooks/x` | 410 stub pointing at the queue | Yes |
| `/api/cron/run`, `/api/cron/publish` | Publishing-queue triggers | Yes |
| `/api/cron/post-reminder` | Scheduled-post FCM reminders | Flagged (depends on reminders decision) |

KEEP: `/api/health`, `/api/me`, `/api/upload`, `/api/payments/*`, `/api/public-content` (calendar shares), `/api/portfolio/track` (portfolio analytics), `/api/cron/check-expired` (subscription/trial expiry → billing, kept), `/api/fcm` (only if FCM kept — flagged).

---

## 5. Database/schema references (all require a Prisma migration in Phase 2)

| Table/field | Serves removed feature |
|---|---|
| `ConnectedAccount` model + `User.connectedAccounts` + `Workspace.connectedAccounts` relations | Social account connections |
| `PublishLog` model + `Content.publishLogs`, `Workspace.publishLogs` relations | Publishing queue/logs UI + queue bookkeeping |
| `AiUsageLog` model + `User.aiUsageLogs` relation | AI quota logging |
| `FcmToken` model + `User.fcmTokens` relation + `admin.ts:604` cleanup | Push infra (**flagged**, only if FCM goes) |
| `Plan.aiGenerationsPerDay` (+ seed values, admin plan form `plan-ai-daily`, `subscriptions.ts:145` default) | AI quotas |
| `Plan.hasPublishing` (+ seed, `billing.ts:137,247`, `mappers.ts:172`, `types/index.ts:117`, admin plan form, `WorkspaceSettingsClient` row) | Publishing plan-gate — call needed: false-out vs drop column |
| `Content.scheduledAt` / `publishedAt` | **Do NOT drop**: `scheduledAt` drives the **kept** marketing calendar; `publishedAt` marks review-flow completion. Only the queue *consumer* of these fields dies |
| `Content.platform/platforms`, `Strategy.publishingFrequency`, `Campaign`/`Lead` models | Kept surface data (calendar filters, post-studio previews, dashboard counts) — **keep**, not in removed list |

Tests touching removed scope: none — `content-workflow.test.ts:63` covers the kept review-status helper; `navigation.test.ts:24` is a comment. No test changes needed in Phase 2.

---

## Suggested Phase 2 scope (pending approval)

Everything marked **Yes** above + dead code in kept files, excluding the flagged items
(FCM chain, post-reminder, wizard AI step, generate-from-SWOT button fate,
`hasPublishing` column vs false-out). Confirm how to resolve those to proceed.

---

# Phase 2 — Cleanup executed (2026-09-20)

## What was deleted (45 files)

- **AI (7):** `src/lib/ai/{service,nara,mock,types}.ts`, `src/lib/actions/ai-usage.ts`, `src/components/strategy-studio/AiAssistantPanel.tsx`, `src/components/swot/SwotGenerateDialog.tsx`
- **Social publishing (34):** `src/lib/publishing/{queue,validation}.ts`, `src/lib/actions/publishing.ts`, `src/lib/meta/*` (6), `src/lib/tiktok/*` (4), `src/lib/x/*` (4), `src/app/api/auth/{meta,tiktok,x}/**` (6), `src/app/api/webhooks/{meta,tiktok,x}/route.ts` (3), `src/app/api/cron/{run,publish,post-reminder}/route.ts` (3), `worker-cron/cron.js`, `(dashboard)/publishing/*` (2), `settings/accounts/*` (2)
- **Analytics (4):** `src/lib/actions/analytics.ts`, `src/app/workspace/[id]/analytics/page.tsx`, `src/app/(dashboard)/analytics/*` (2)
- **New util:** `src/lib/utils/content.ts` (`validateContentLength` relocated from deleted `lib/meta` — used by kept post-studio)

## Dead code removed in kept files

`billing.ts` (AI quota fns + `checkPublishingAllowed`), `swot.ts` (AI block), `StrategyStudio.tsx` (AI panel wiring), `SwotBoard.tsx` + `SwotInsightsPanel.tsx` (generate flow), wizard `page.tsx` (AI Review step → 3-step wizard, Complete moved to step-3 nav), `StudioEditorPanel.tsx` (import path), `StudioPreviewPanel.tsx` (label), `StrategyDashboard.tsx` (copy), `marketing/mockups.tsx` (AI panels), `app/layout.tsx` (metadata), `settings/SettingsClient.tsx` (Publishing tab + waitlist + `joinPublishingWaitlist` action), `WorkspaceSettingsClient.tsx` (Automated Publishing row), `admin.ts` (`hasPublishing`/`aiGenerationsPerDay` in mappers + upsert, `connectedAccount`/`aiUsageLog` deleteMany), `mappers.ts` (`mapPublishLog`, `mapConnectedAccount`, plan fields), `types/index.ts` (`ConnectedAccount`, `PublishLog`, plan fields), `seed.ts` (plan fields), `workspace.ts` (connected-platform query — directory now shows no connected platforms), admin `SettingsClient.tsx` (plan AI/publishing columns + form fields).

## DB migration — `20260920202605_remove_ai_publishing_analytics` (applied)

Dropped tables `connected_accounts`, `publish_logs`, `ai_usage_logs`; dropped `plans.ai_generations_per_day`, `plans.has_publishing`. Kept `scheduledAt/publishedAt/platforms`, all FCM tables.

## Verification

`tsc` clean · `eslint` 0 errors · `vitest` 68/68 · `next build` clean ·
Kept APIs: health 200, me 401 (correct unauthenticated), check-expired 200, fcm/upload/public-content/portfolio-track/payments 401/400/202 by method (no 500s) ·
Deleted routes (`/api/auth/meta`, `/api/cron/run`) → 404.

## Remaining TODOs

- Dead-but-harmless `aiToday` usage plumbing in `billing.ts`/`subscriptions.ts` (produced, never consumed) — remove anytime.
- `joinPublishingWaitlist` action removed with its UI; `publishing_waitlist` table (if ever created in prod) is orphaned data, not code.
- Product copy still mentions removed concepts in a few spots if you want a copy pass later (FAQ/pricing already portfolio-positioned).
