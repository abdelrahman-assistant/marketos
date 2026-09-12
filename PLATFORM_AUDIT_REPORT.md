# Platform Audit Report
## Date: 2026-09-12
## Summary: 34 critical, 71 warnings, 26 info

> Read-only audit of `src/`, `prisma/schema.prisma`, `package.json`, `next.config.ts`.
> No files were modified. No git commands were run. No deployments were performed.

**Stack:** Next.js 16.2.12 (standalone), React 19.2.4, Prisma 5.22.0 + PostgreSQL, Tailwind v4, FullCalendar 6.1, Tiptap 3.29, next-themes, firebase, ioredis, jose/jsonwebtoken, bcryptjs.
**Routes:** ~75 `page.tsx` files (dashboard group, workspace `[id]` group, `/settings`, `/u/[username]`, `/share/*`, `/admin`, auth, marketing). 3 `loading.tsx` files, 1 `error.tsx` file. 22 API routes. 31 server-action modules in `src/lib/actions/`.

---

### 🔴 Critical Issues (breaks functionality)

#### C1 — `Workspace.owner` has no `onDelete` policy
- File path: `prisma/schema.prisma`
- Line number: 115
- Description: `owner User @relation("WorkspaceOwner", fields:[ownerId], references:[id])` declares no `onDelete`. Deleting a User who owns workspaces hits a foreign-key error (or blocks silently depending on DB defaults). There is no documented Restrict vs Cascade policy.
- Suggested fix: Decide policy explicitly (Restrict + block delete in UI with transfer-ownership flow, or Cascade behind confirmation + audit log) and add the `onDelete` clause.

#### C2 — `WorkspaceMember.user` has no `onDelete`
- File path: `prisma/schema.prisma`
- Line number: 152
- Description: `user User? @relation(fields:[userId], references:[id])` has no `onDelete`. Deleting a User leaves a member row with a dead `userId`, and the `@@unique([workspaceId, userId])` then blocks re-inviting the same user/email cleanly.
- Suggested fix: Set explicit `onDelete: Cascade` (remove membership with user) or `SetNull`, plus cleanup of orphan rows.

#### C3 — `Content.assignedTo` / `reviewerId` / `approvedBy` are FK-less strings
- File path: `prisma/schema.prisma`
- Line numbers: 185, 186, 189
- Description: These reference users by ID string with no relation and no index. Deleting a user leaves dangling IDs. `src/lib/actions/admin.ts:569-570` manually nulls them as a workaround, proving the gap.
- Suggested fix: Add optional FK relations to `User` with `onDelete: SetNull` plus indexes.

#### C4 — `ContentComment.parentId` and `StrategyComment.parentId` have no self-relation
- File path: `prisma/schema.prisma`
- Line numbers: 224, 345
- Description: Thread replies have no FK to the parent comment, no index, no cascade. Deleting a parent orphans children; `addStrategyComment` accepts any `parent_id` without same-strategy validation.
- Suggested fix: Add self-relation (`parent` / `children`) with `onDelete: Cascade` or `SetNull` plus index, and validate parent belongs to the same content/strategy.

#### C5 — `PlanningItem.contentId` has no FK to `Content`
- File path: `prisma/schema.prisma`
- Line number: 438
- Description: `contentId String?` is a loose link. Deleting Content leaves a dangling planning link; `src/lib/actions/content.ts:241` updates by `contentId` assuming existence.
- Suggested fix: Add optional FK to `Content` with `onDelete: SetNull` plus index on `contentId`.

#### C6 — `Task.authorId` / `assignedToId` have no FK to `User`
- File path: `prisma/schema.prisma`
- Line numbers: 519, 520
- Description: Assignee checks (`tasks.ts:220`, `content.ts:253`) are application-only. DB permits orphans; deleting a user silently breaks task ownership display.
- Suggested fix: Add optional FKs with `onDelete: SetNull` plus indexes.

#### C7 — `createWorkspace` is non-transactional (orphan workspace risk)
- File path: `src/lib/actions/workspace.ts`
- Line numbers: 58-79
- Description: `workspace.create` then `workspaceMember.create` run as two separate writes. If the member insert fails, an ownerless workspace remains with no admin member.
- Suggested fix: Wrap both creates in a single Prisma `$transaction`.

#### C8 — Portfolio project sync is non-transactional (half-saved portfolio)
- File path: `src/lib/actions/portfolio.ts`
- Line numbers: 330-435, 439-443, 543-557
- Description: Per-project `create/update + deleteMany + createMany` run sequentially in a loop with no transaction. A crash mid-loop or between `deleteMany` and `createMany` leaves a page with zero items or a half-synced portfolio. Concurrent autosaves (~1500ms debounce in `BuilderClient.tsx`) race on the same `deleteMany`.
- Suggested fix: Wrap the whole project sync (including deleted-project cleanup) in `prisma.$transaction`; replace per-row deletes with a single `deleteMany where id notIn keptIds`.

#### C9 — Project slug `P2002` on Arabic/duplicate titles
- File path: `src/lib/actions/portfolio.ts`
- Line numbers: 334-349
- Description: Slug dedupe uses only an in-memory `usedSlugs` Set. Two pages titled identically, or Arabic titles that collapse to `project` after `replace(/[^a-z0-9]+/g,'-')`, hit `@@unique([profileId, slug])` → `P2002` → generic `{success:false}` → autosave error loop with no field-level highlight. `createProjectPage` has the same race with a single retry.
- Suggested fix: Query existing slugs per `profileId`, suffix with counter in a loop, catch `P2002` with retry; transliterate Arabic or fall back to `project-<shortId>`; never allow empty slug save.

#### C10 — `updateProjectPage` mass-assigns unfiltered `pageData`
- File path: `src/lib/actions/portfolio.ts`
- Line numbers: 530, 546
- Description: `const { items, ...pageData } = data` then `prisma.projectPage.update({ data: pageData })` allows a caller to overwrite `profileId/slug/sortOrder/isPublished` and `type` arrives without validation (coerced to `external_link` silently downstream).
- Suggested fix: Whitelist updatable fields and validate `type` against an enum before write.

#### C11 — Admin actions have zero auth (`getAdminStats`, `getAdminUsers`, `getUserDetails`, `updateUserPlan`, `deleteUser`, audit, notes, analytics)
- File path: `src/lib/actions/admin.ts`
- Line numbers: 125, 148, 252, 297, 321, 335, 448, 486, 506, 530, 555, 636
- Description: These exported server actions call no `getCurrentUser/requireUser/isAdminUser`. `getAdminUsers` dumps emails, plans, subscriptions, workspaces, `lastLoginAt`; `updateUserPlan` takes `adminId` from the client and can forge `subscriptionEvent.createdBy`; `deleteUser` hard-deletes workspaces/members/payments/sessions for an arbitrary `userId`.
- Suggested fix: Gate every export with `requireUser()` + `isAdminUser()` check, derive `adminId` from session, never from client input.

#### C12 — `cancelWorkspaceSubscription` has no workspace auth
- File path: `src/lib/actions/subscriptions.ts`
- Line number: 176
- Description: Only `requireUser()`. Any authenticated user can cancel any workspace subscription by ID.
- Suggested fix: Add `requireWorkspaceAccess(workspaceId, 'admin')`.

#### C13 — Cron routes fail open when API key is unset
- File path: `src/app/api/cron/check-expired/route.ts`, `src/app/api/cron/run/route.ts`, `src/app/api/cron/publish/route.ts`
- Line numbers: 8-11, 6-12, 5-11
- Description: Pattern `if (apiKey && authHeader !== Bearer)` means when `CRON_API_KEY` is unset, anyone can trigger mass downgrade/expire and publishing queue execution. `publish` also accepts arbitrary `workspace_id`.
- Suggested fix: Fail closed: `if (!apiKey) return 500; if (authHeader !== Bearer) return 401`; validate UUID; unify secret name with `post-reminder` (`CRON_SECRET`).

#### C14 — Meta webhook skips verification when signature is missing
- File path: `src/app/api/webhooks/meta/route.ts`
- Line numbers: 37-45
- Description: `if (signature) { verify }` — an unsigned POST skips verification entirely and is processed. Also uses `Buffer.from(hex,'utf8')` instead of hex encoding.
- Suggested fix: `if (!signature) return 403`; verify with `crypto.timingSafeEqual` over hex buffers.

#### C15 — Public content routes expose non-published statuses
- File path: `src/app/api/public-content/route.ts`, `src/lib/actions/shared-links.ts`
- Line numbers: 20-41, 56-79
- Description: Filters only `deletedAt`, not `status`. A shared calendar slug exposes `draft/in_review/changes_requested/approved` with `title/caption/mediaUrls/plannedAt/scheduledAt`. No rate limit enables slug enumeration.
- Suggested fix: Allowlist `status: 'published'` (or approved/ready), project only public fields, add throttling.

#### C16 — `getPublicSwotCards(workspaceId)` is raw-IDOR
- File path: `src/lib/actions/swot.ts`
- Line number: 70
- Description: Takes a raw `workspaceId` with no share-token/slug check. `share/swot/[slug]/page.tsx:61-65` resolves the slug then passes the raw ID, but the action is directly callable with any workspace ID → full SWOT dump.
- Suggested fix: Change signature to `getPublicSwotCardsBySlug(slug)` with a `sharedLink` lookup and `isActive` check.

#### C17 — `getPublicPlanningItems(documentId)` / `getPublicWorkspaceBrand` lack share validation
- File path: `src/lib/actions/planning-documents.ts`
- Line numbers: 275, 283
- Description: Accept raw IDs with no `publicId` check. Any `documentId` yields all planning items.
- Suggested fix: Gate by share lookup: `getPublicPlanningItems(publicId)` → resolve via `planningShare` → scope query.

#### C18 — `getPublicStrategyVersions(strategyId)` dumps history without share binding
- File path: `src/lib/actions/strategy-shares.ts`
- Line number: 124
- Description: Takes raw `strategyId` with no `publicId`/revocation check. Guessing a UUID dumps entire version history even after revoke. `share/strategy/[slug]/page.tsx:72` calls it with `data.strategy.id`.
- Suggested fix: Change to `getPublicStrategyVersions(publicId)`, resolve via share, limit fields, paginate.

#### C19 — OAuth `access_token` / `refresh_token` returned to the browser
- File path: `src/lib/actions/publishing.ts`
- Line numbers: 20-32
- Description: `getConnectedAccounts` returns `decryptToken(accessToken)` and `refresh_token` in clear to any workspace member. Any XSS or member exfiltrates OAuth tokens.
- Suggested fix: Never return secrets; return masked/status only; decrypt server-side only inside `publishSingleItem`/cron.

#### C20 — `upsertPublishLog` has no ownership check (log forgery)
- File path: `src/lib/actions/publishing.ts`
- Line number: 115
- Description: Only `requireUser()`. Any authenticated user can forge publish logs for any `content_id`.
- Suggested fix: Look up content, then `requireWorkspaceAccess(content.workspaceId)`.

#### C21 — `storeConnectedAccount` / `publishSingleItem` lack workspace authz
- File path: `src/lib/actions/publishing.ts`
- Line numbers: 385, 138
- Description: `storeConnectedAccount` accepts unauthenticated `workspace_id` → rogue account injection; `publishSingleItem(contentId, workspaceId)` never checks `content.workspaceId === workspaceId` and has no role check.
- Suggested fix: `requireWorkspaceAccess(workspace_id, 'admin')` for store; `requireWorkspaceAccess(content.workspaceId, 'manager')` + equality check + `checkPublishingAllowed()` for publish.

#### C22 — Portfolio/project IDOR (any admin can overwrite any portfolio)
- File path: `src/lib/actions/portfolio.ts`
- Line numbers: 301, 536, 582
- Description: Only `requirePortfolioAdmin()` (any workspace admin). `updatePortfolio` updates `pageSection` by `sec.id` with no profile-ownership check; `profileId: data.id` is client-controlled; `update/deleteProjectPage` use raw `where: { id }`.
- Suggested fix: Verify `section.page.profile.userId === user.id` and `project.profile.userId === user.id` before write.

#### C23 — Draft project pages are publicly readable (missing `isPublished` filter)
- File path: `src/app/u/[username]/projects/[slug]/page.tsx`
- Line numbers: 8, 24
- Description: Both `generateMetadata` and the detail query omit `isPublished`. Draft `isPublished:false` projects are readable by guessing `username/slug`, unlike parent `u/[username]/page.tsx:27,32` which filters correctly.
- Suggested fix: `where: { slug, profile: { username }, isPublished: true }`.

#### C24 — Planning date crash (`Invalid Date` → `RangeError`)
- File path: `src/components/planning/PlanningSheet.tsx`
- Line numbers: 298-301, 309-311
- Description: `new Date(next).toISOString()` on free-text date cells throws synchronously on invalid input (`Invalid Date`), hitting React error boundary or stuck `saveState='error'`. No validation.
- Suggested fix: Validate with `!isNaN(Date.parse)` + `YYYY-MM-DD` regex; toast on invalid; never throw inside `applyChange`/`flushNow`.

#### C25 — Members multi-workspace privilege escalation
- File path: `src/lib/actions/members.ts`
- Line numbers: 194-197, 223-253
- Description: Permission is checked only for the primary `workspaceId`, then the loop creates/updates memberships for every `targetWorkspaceIds` (default: all `ownedWorkspaces` from `CreateMemberModal:47-51`) without per-workspace checks. Tampered requests grant access to arbitrary workspaces; default over-provisions.
- Suggested fix: Verify `requireWorkspaceAccess` for each target ID, or restrict to `[workspaceId]` unless explicit multi-select is confirmed.

#### C26 — `deleteMedia` deletes victim media (unscoped final update)
- File path: `src/lib/actions/media.ts`
- Line numbers: 53-69
- Description: Scoped `findMany({ id, workspaceId })` for the check, but final `prisma.media.update({ where: { id } })` is unscoped. A guessed `id` plus own `workspaceId` deletes victim media.
- Suggested fix: `where: { id, workspaceId }` or abort when the scoped lookup is empty. `deleteMediaBatch/Safe` already use scoped `updateMany` — copy that pattern.

#### C27 — `deleteMediaFileHard(id, userId)` trusts client `userId`
- File path: `src/lib/actions/mediaFile.ts`
- Line number: 33
- Description: `userId` is a client param; `findFirst({ id, userId: param })` never verifies `param === session.user.id`. Knowing `victimUserId + fileId` deletes the victim file.
- Suggested fix: Reject when `userId !== user.id`; query with `userId: user.id`.

#### C28 — Strategy version snapshot race (`P2002`)
- File path: `src/lib/actions/strategy.ts`
- Line number: 228-245
- Description: Read-max-version then `create nextVersion+1` races under concurrency; second writer hits `@@unique([strategyId, version])` unhandled.
- Suggested fix: Serializable transaction / advisory lock or catch `P2002` with retry.

#### C29 — Billing/subscription duplicate active subs + fabricated limits
- File path: `src/lib/actions/billing.ts`, `src/lib/actions/subscriptions.ts`
- Line numbers: 168-174, 47-84, 137-153
- Description: `getCurrentPlanInfo` auto-creates a `free` subscription without unique guard/transaction — concurrent calls create duplicates. `buildPlanInfo` fabricates a `Plan` with zeros (`workspaceLimit:0`, `postsPerMonth:0`), so callers immediately fail limits.
- Suggested fix: Partial unique (`userId` where active) + `upsert`/catch `P2002`; fetch the full plan row instead of a stub.

#### C30 — `Media references` loads entire workspace into memory
- File path: `src/lib/actions/media.ts`
- Line number: 109-113
- Description: `countMediaReferences` loads all `mediaUrls` arrays and does JS `includes` — O(workspace size) per `deleteMediaSafe` call.
- Suggested fix: Use DB array filter (`has`) + `count`.

#### C31 — Admin analytics loads up to 200k rows into memory
- File path: `src/lib/actions/admin.ts`
- Line numbers: 128, 135-138, 156, 174-177, 648-744
- Description: `getAdminUsers` loads the entire users table then filters/slices in JS for 20 rows; `getAdminStats` sums payments in JS instead of `_sum`; `getAdminAnalytics:collectAll` loads users/payments/subs/workspaces for series math — OOM risk.
- Suggested fix: Push search/filter/pagination to DB (`where/skip/take`), use `aggregate _sum` and `groupBy`.

#### C32 — `deleteUser` is non-transactional mass delete with cascade wipe
- File path: `src/lib/actions/admin.ts`
- Line numbers: 555-593
- Description: ~12 sequential hard deletes/updates with `try/catch` returning `{error}` but no rollback. Mid-failure leaves a half-deleted user; `workspace.deleteMany` cascades (schema has Cascade to 14 children) irreversibly wiping all owned workspace data with no audit record.
- Suggested fix: Transaction + soft-delete + mandatory audit + confirmation guard; block hard delete with active subscriptions.

#### C33 — Dashboard strategy page renders null strategy into live editor
- File path: `src/app/(dashboard)/strategy/[id]/page.tsx`
- Line numbers: 10-22
- Description: Unlike `workspace/[id]/strategy/[strategyId]/page.tsx:29-31` which calls `notFound()`, the dashboard version passes `strategy=null` as `initialStrategy` to `StrategyStudio`. The editor boots with `title=''`, `doc=null`, and autosave calls `updateStrategyContent(strategyId, ...)` on a non-existent/wrong-workspace ID → 500 or overwrite risk.
- Suggested fix: `if (!strategy) notFound()`; disable autosave when `!initialStrategy`.

#### C34 — `joinPublishingWaitlist` throws `ReferenceError` (`crypto` not imported)
- File path: `src/lib/actions/settings.ts`
- Line numbers: 27-32
- Description: Calls `crypto.randomUUID()` without importing `crypto`. In the server-action runtime this throws `ReferenceError`, caught by the outer catch as a generic waitlist failure. Inner `catch {}` also masks DB errors with a false `{success:true}`.
- Suggested fix: `import { randomUUID } from 'crypto'`; propagate DB errors; move table to Prisma schema/migration instead of raw `CREATE TABLE IF NOT EXISTS`.

---

### 🟡 Warnings (degrades experience)

#### W1 — Missing composite indexes on hot soft-delete + status + date filters
- File path: `prisma/schema.prisma`
- Line numbers: 200 (`Content`), 525 (`Task`), 443-444 (`PlanningItem`), 486 (`CalendarEvent`), 506 (`SwotCard`), 545 (`Campaign`), 634 (`Media`), 417 (`PlanningDocument`)
- Description: Only single-column `@@index([workspaceId])` exists, but queries filter `workspaceId+deletedAt`, `+status`, `+plannedAt/scheduledAt/startAt/dueDate`. Full scans at scale.
- Suggested fix: Add composites, e.g. `[workspaceId, deletedAt]`, `[workspaceId, status, deletedAt]`, `[workspaceId, plannedAt]`, `[workspaceId, scheduledAt]`, `[workspaceId, dueDate]`, `[workspaceId, category, deletedAt]`.

#### W2 — Missing indexes on `ContentComment.userId/parentId`, `StrategyComment.userId/parentId`, `PublishLog.workspaceId/status/attemptedAt`, `Subscription.workspaceId/status`, `Payment.status/provider/orderId`, `ConnectedAccount.platform/status/userId`
- File path: `prisma/schema.prisma`
- Line numbers: 230, 351, 614-616, 710-711, 747-748, 584
- Description: Frequent filters/joins (`analytics.ts:62` joins via `content.workspaceId`; `publishing.ts:62-77` two-step `in:ids` workaround; `billing.ts:116,273,310` filter `userId+status+deletedAt`) have no supporting index.
- Suggested fix: Add the listed single and composite indexes; add direct `workspaceId` filter for publish logs.

#### W3 — `SharedLink.slug` and `Lead.email` lack uniqueness/indexes
- File path: `prisma/schema.prisma`
- Line numbers: 837, 553
- Description: `SharedLink.slug` has no `@unique`; `shared-links.ts:24` creates `randomUUID` with no DB guarantee and `:45` uses nondeterministic `findFirst`. `Lead.email` has no unique/index; `createLead` never dedupes.
- Suggested fix: `SharedLink.slug @unique` + `@@index([slug, isActive])`; `Lead.email` unique or indexed with dedupe policy.

#### W4 — `Plan.name` lookup without unique/index; `SubscriptionEvent`/`Payment`/`AdminAuditLog` missing secondary indexes
- File path: `prisma/schema.prisma`
- Line numbers: 683, 728, 747-748, 798-800
- Description: Lookups by `name=free`, `eventType/createdAt`, `status/provider/orderId`, `action/createdAt` scan.
- Suggested fix: Unique or index on `Plan.name`; add the secondary indexes.

#### W5 — `Workspace.settings Json` required with no default; Strategy/Content empty-string fallbacks
- File path: `prisma/schema.prisma`
- Line numbers: 119, 175-179, 258-296
- Description: Every workspace create must pass `{}` (`workspace.ts:65` does) but raw inserts fail. Strategy/Content coerce missing fields to `''`/`[]` (`strategy.ts:136-168`, `content.ts:95-99`), polluting data and hiding missing input.
- Suggested fix: `@default("{}")` for settings; make descriptive fields nullable with defaults; validate non-empty at the action layer instead of `''` sentinels.

#### W6 — `ConnectedAccount @@unique([platform, accountId])` blocks multi-workspace reuse
- File path: `prisma/schema.prisma`
- Line number: 583
- Description: The same social account cannot be connected in two workspaces.
- Suggested fix: If reuse is intended, scope uniqueness to `[workspaceId, platform, accountId]`.

#### W7 — `Payment.orderId` has no uniqueness (webhook double-apply)
- File path: `prisma/schema.prisma`
- Line number: 739
- Description: Duplicate webhook retries can double-insert. `payments/webhook` mitigates active-status short-circuit but never cross-checks amount vs plan price.
- Suggested fix: Unique `orderId` where the provider guarantees it, plus idempotency check and amount-vs-plan verification.

#### W8 — ~25/30 server-action modules have zero `try/catch`; `P2025`/`P2002`/`P2003` bubble as 500s
- File path: `src/lib/actions/workspace.ts`, `dashboard.ts`, `content.ts`, `strategy.ts`, `tasks.ts`, `calendar.ts`, `planning.ts`, `planning-documents.ts`, `content-library.ts`, `media.ts`, `subscriptions.ts`, `campaign.ts`, `content-workflow.ts`
- Description: Not-found, unique-violation, and FK errors surface as raw 500s. No module uses `$transaction` for multi-write flows.
- Suggested fix: Map Prisma error codes to field errors; wrap multi-write flows in transactions.

#### W9 — N+1 sequential writes in loops
- File path: `src/lib/actions/portfolio.ts:55-57,78-86,295-311`; `src/lib/actions/members.ts:223-253`; `src/lib/actions/swot.ts:163-168`; `src/lib/actions/media.ts:86-98`
- Description: `for ... await update/delete` per section/card/item/image. Correctness holds but latency scales linearly and mid-loop throws leave partial state.
- Suggested fix: Batch with `deleteMany`/`updateMany` inside `$transaction`; settle external destroys with `Promise.allSettled`.

#### W10 — `requireWorkspaceAccess` runs 2 sequential queries on every action (hot-path latency)
- File path: `src/lib/actions/members.ts:43-72`
- Description: Every server action pays workspace + member lookups, uncached; some actions call it plus `requireUser` again.
- Suggested fix: Cache per-request or join member+workspace in one query.

#### W11 — `requireWorkspaceOwner` is misnamed (actually `manager`)
- File path: `src/lib/actions/members.ts:74`
- Description: Returns `requireWorkspaceAccess(id, 'manager')`. Every caller believing “owner-only” (content, campaign, planning, strategy, shared-links, publishing) actually allows managers.
- Suggested fix: Rename to `requireManager`; add a true `requireOwner` (`ownerId === user.id || role === 'admin'`).

#### W12 — `updateWorkspaceSettings(manager)` allows status escalation
- File path: `src/lib/actions/workspace.ts:231`
- Description: Accepts `status` (`paused/archived`) while `changeWorkspaceStatus` requires `admin`. Managers bypass the admin gate.
- Suggested fix: Require `admin` when `status` is present, or strip `status` from this action.

#### W13 — Planning write gate missing for employees (permanent error state)
- File path: `src/lib/actions/planning.ts:89,119-124`, `src/components/planning/PlanningSheet.tsx:255-266`
- Description: `listPlanningItems` allows any member but `update/delete` require manager. Employees see an editable grid; every debounced flush throws `Forbidden` → stuck `error` state with no toast, no retry, no rollback; unmount flush `.catch(()=>{})` silently drops.
- Suggested fix: Pass `role` prop, set grid `readOnly` for employees, add error toast + retry queue + `beforeunload` guard.

#### W14 — `getWorkspaceMembers` leaks `invite_token` to employees
- File path: `src/lib/actions/members.ts:90-121`
- Description: `requireWorkspaceAccess('any')` lets employees list members including raw `invite_token`, `email`, `invited_by`.
- Suggested fix: Require `manager` or strip `invite_token` for employees; return active tokens to `manager+` only.

#### W15 — Media scoping gaps (`getMediaById` returns soft-deleted; Cloudinary failure = 500; batch partial)
- File path: `src/lib/actions/media.ts:57-69,75-80,86-98`
- Description: `findMany` for a single ID; external `destroyCloudinaryAsset` unhandled; destroy-then-DB-fail leaves divergence; batch `Promise.all(destroy)` aborts after partial destroys.
- Suggested fix: `findFirst` with `deletedAt: null`; handle external failure explicitly; settle all destroys then update.

#### W16 — `getMediaFileByShareToken` spreads all columns to anonymous callers
- File path: `src/lib/actions/mediaFile.ts:57`, `src/app/share/file/[shareToken]/page.tsx:12,22`
- Description: `return { ...file }` exposes `userId`, absolute disk `path`, `storedName`, `cloudinaryId`, `purpose`.
- Suggested fix: Select only `{ filename, publicUrl, mimeType, size, fileType, createdAt }`.

#### W17 — Public share pages over-fetch internal fields
- File path: `src/app/share/PublicCalendarView.tsx:68-70`, `src/lib/actions/content-shares.ts:94`, `src/lib/actions/strategy-shares.ts:96`
- Description: Anonymous responses include `assigned_to/reviewer_id/review_notes/approved_by/workspace_id`, full `Strategy` (collaborators, `created_by`, internal JSON), `versionCount`.
- Suggested fix: Project to public whitelists (`id/title/caption/platform/media_urls/planned_at` for calendar; whitelisted content/strategy fields).

#### W18 — Portfolio metadata not synced (`User`/`Profile` vs `UserProfile`)
- File path: `src/lib/actions/settings.ts:70-89`
- Description: Account save updates `User` + `Profile` but not portfolio `UserProfile.displayName/avatarUrl`. Settings shows the new name while `/u/username` still shows the old one.
- Suggested fix: Also update `UserProfile` where `userId`, or document the separation in UI.

#### W19 — `changeAccountPassword` skips revocation; password-less takeover
- File path: `src/lib/actions/settings.ts:114-128`
- Description: When `passwordHash` is null (OAuth user), no `currentPassword`/OTP is required — a hijacked session can set a persistent password. No `deleteAllSessions` after change.
- Suggested fix: Require email OTP for password-less accounts; revoke other sessions.

#### W20 — PostStudio `busy` flag never resets; snapshot never updates
- File path: `src/components/post-studio/PostStudio.tsx:151-167,171-182,184-199`
- Description: `saveFields` returns without `setBusy(false)` on success; `handleSaveDraft` pushes route without reset — cancelled navigation leaves the save button stuck. `handleSave` diffs against the initial `content` prop (never updated), causing redundant writes; employee `Save Draft` on `changes_requested` toasts success while the server keeps the old status.
- Suggested fix: `finally { setBusy(false) }`; track a `savedSnapshot` ref; hide or correctly handle Save Draft for non-managers.

#### W21 — Content workflow date-type inconsistency + unfriendly transition errors
- File path: `src/lib/actions/content-workflow.ts:74-89`, `src/lib/actions/content.ts:182-229`
- Description: `submitContentForReview` passes ISO string for a `DateTime` field while `approveContent` uses `Date`; raw `Cannot move from X to Y` reaches toasts; camelCase date keys bypass `CONTENT_DATE_FIELDS` validation.
- Suggested fix: Use `new Date()` everywhere; map transition errors to friendly messages; accept both snake/camel keys.

#### W22 — Calendar drops null-date items silently; past-date creation blocked without clarity; drag lies on unknown types
- File path: `src/lib/actions/calendar.ts:91-174,261,288`, `src/components/CalendarView.tsx:316-394`
- Description: Null dates map to `null as unknown as string` then filter silently; retrospective backfill impossible (`assertNotPast`); unknown event types hit `default: break` yet toast `Event moved` success.
- Suggested fix: Filter nulls in Prisma `where`; add `allowPast` for `custom` type; throw on unknown types so the UI reverts.

#### W23 — Calendar timezone shift (`T09:00:00` → UTC)
- File path: `src/components/calendar/QuickCreatePopover.tsx:38-41,252`
- Description: Local 09:00 is converted to UTC without a zone selector; near-midnight/DST cases shift the day; FullCalendar converts back, causing off-by-one in some zones.
- Suggested fix: Store date-only or explicit zone; add a timezone selector.

#### W24 — Members invite flow is dead code; existing-user auto-join without consent
- File path: `src/components/members/InviteMemberModal.tsx:1-68`, `src/lib/actions/members.ts:214-260,287-379`
- Description: `InviteMemberModal` header says intentionally not wired; `inviteMember` always returns `{sentByEmail:false}` (no email delivery) so `getInviteContext/acceptInvite` are unusable. Meanwhile `createMember` silently attaches existing emails with `acceptedAt:now`, leaking existence and bypassing consent.
- Suggested fix: Wire the invite modal behind a flag with Resend delivery, or remove it; require invite-accept for existing users; return generic success to low-priv callers.

#### W25 — `deleteOrphanedUser` swallows errors; orphan portfolio handling undefined
- File path: `src/lib/actions/members.ts:429-449`
- Description: `try/catch` only logs; caller believes cleanup succeeded; 3 deletes run without transaction; portfolio (`UserProfile`) fate on user delete is unhandled (restrict-throw vs cascade-wipe).
- Suggested fix: Re-throw or return status; transaction; block deletion when a portfolio exists or transfer ownership.

#### W26 — Auth cookie/session inconsistencies
- File path: `src/lib/auth.ts:208-224`, `src/lib/guards.ts:5-15`, `src/lib/actions/auth.ts:27-43`, `src/lib/actions/workspace.ts:214-218`
- Description: `getCurrentUser` hardcodes `session_token` while actions use `SESSION_COOKIE_NAME`; three auth entrypoints (`auth.ts`, `guards.ts`, `members.ts:requireUser`) drift; `is_admin` cookie is JS-readable and trusted by middleware; `active_workspace` lacks `secure/maxAge` and is unsigned; OAuth temp cookies force `secure:true` breaking `http://localhost`.
- Suggested fix: Single `SESSION_COOKIE` constant; consolidate guards; `is_admin httpOnly:true` or derive server-side; sign `active_workspace`; `secure` only in production.

#### W27 — Password policy inconsistent; no login rate-limit; email verification unenforced
- File path: `src/lib/actions/auth.ts:61,132`, `src/lib/actions/settings.ts:106`, `src/lib/auth.ts:78,101`
- Description: Signup/reset allow 6 chars while account change requires 8; no complexity/breach-list/rate-limit/lockout on login (credential stuffing); `login` never checks `emailVerified`.
- Suggested fix: Standardize to ≥10 chars, add 5/min IP+email rate limit with failure logging, gate sensitive actions on verification.

#### W28 — Invite tokens never expire and leak via member list
- File path: `src/lib/actions/members.ts:262,317-330`
- Description: `crypto.randomUUID()` with no `expiresAt` (`invitedAt` never checked); `inviteToken` returned to any role via `getWorkspaceMembers`.
- Suggested fix: Add 7-day `expiresAt`, use `randomBytes(32).hex`, omit token from list or restrict to `manager+`.

#### W29 — `getWorkspacePlanInfo` is IDOR + state-changing read
- File path: `src/lib/actions/subscriptions.ts:44-84`
- Description: Only `requireUser()`, no membership check, and auto-creates a subscription on read.
- Suggested fix: Add `requireWorkspaceAccess`; separate read from create.

#### W30 — Hardcoded colors bypassing CSS variables (theme breakage)
- File path: `src/components/portfolio/templates/ClassicTemplate.tsx:352,421,957`, `src/app/profile/builder/BuilderClient.tsx:107-114,1623,1629,1669`, `src/app/workspace/WorkspaceManager.tsx:40-52,75`, `src/components/CalendarView.tsx` + `src/styles/calendar.css:5,11,152,185,201-202,243,253,259-261,399,513,518,563`, `src/lib/calendar/types.ts:67-74`, `src/lib/calendar/holidays.ts:75`, `src/lib/planning-templates.ts:54,62,74,87,101,114`, `src/components/strategy-studio/StrategyEditor.tsx:145-152`, `src/components/strategy-studio/StrategyStudio.tsx:404-407`, `src/lib/calendar-utils.ts:29`, `src/components/CalendarEventContent.tsx:58-59,110-111`, `src/components/planning/PlanningSheet.tsx:785-787`, `src/components/calendar/EventDetailsModal.tsx:213,215,217-218`, `src/app/share/file/[shareToken]/page.tsx:45,74`
- Description: Hex/RGBA literals instead of `var(--color-*)` break dark mode and re-theming.
- Suggested fix: Lint-ban `#[0-9a-f]{3,6}` and `rgba?(` outside theme CSS; map to `var(--color-danger/success/warning/primary/surface)` and `color-mix()`.

#### W31 — Entire portfolio builder has zero i18n coverage
- File path: `src/app/profile/builder/BuilderClient.tsx`, `SectionManager.tsx:89-119`, `ProjectManager.tsx:176-604`, `ThemeSettings.tsx:111-344`, `WorkspacePickerModal.tsx:52-135`
- Description: Zero `useI18n()/t()` hits; all labels, toasts, empty states are hardcoded English. Public `ClassicTemplate.tsx:325-358,492,542,651,748` uses `lang==='ar'?...:...` ternaries instead of `t()`. Mixed Arabic-only placeholders exist in `ContentLibraryManager.tsx:174`, `ContentItemDrawers.tsx:208,213`.
- Suggested fix: Wrap builder in `useI18n()`, add keys to `phrases.ts`/`dictionary.ts`, replace ternaries with `t()`.

#### W32 — Missing `loading.tsx` on ~70 routes; async actions without pending state
- File path: `src/app/` (only `app/loading.tsx`, `workspace/loading.tsx`, `workspace/[id]/loading.tsx` exist)
- Description: Dashboard, admin, auth, settings, workspace modules, share, `u/*`, builder routes show blank during server fetch. `BuilderClient:565 handlePublish` has no loading flag; builder uploads show preview with no progress; `WorkspacePickerModal:120` is text-only.
- Suggested fix: Add per-segment `loading.tsx` with `Skeleton`; reuse `Button loading` + `disabled`; add upload `uploading` booleans.

#### W33 — Only root `error.tsx` exists; empty states inconsistent
- File path: `src/app/error.tsx` (only); `src/app/profile/builder/BuilderClient.tsx:213,253,1502,1623,1634,1884,2049,2210`, `ProjectPageView.tsx:164,190`, `ClassicTemplate.tsx:492,542,651,748`
- Description: No nested `workspace/error.tsx`, `settings/error.tsx`, `builder/error.tsx`, etc. — throws bubble to root losing context. Empty states are raw `<p>` instead of `EmptyState` (good examples: `TasksPage:242`, `ContentLibrary:214`, `FilesLibrary:247`).
- Suggested fix: Add segment `error.tsx` with retry + `t()`; replace raw empty text with `<EmptyState title description action />`.

#### W34 — `next.config.ts` is minimal (no images/perf hardening)
- File path: `next.config.ts:1-7`
- Description: Only `output:'standalone'`; missing `images.remotePatterns/formats`, `compress`, `experimental.optimizePackageImports`, `poweredByHeader:false`.
- Suggested fix: Add Cloudinary/Supabase remote patterns, AVIF/WebP, `optimizePackageImports: ['lucide-react','@dnd-kit/core','framer-motion']`.

#### W35 — Client waterfalls instead of async Server Components
- File path: `src/components/CalendarView.tsx`, `strategy-studio/StrategyLibrary.tsx:110`, `StrategyStudio.tsx:124`, `content-library/ContentLibrary.tsx:43`, `files/FilesLibrary.tsx:111`, `tasks/TasksPage.tsx:77`, `workspace/WorkspaceManager.tsx:200`, `profile/builder/BuilderClient.tsx:102`, `(admin)/admin/AdminPageClient.tsx:101`
- Description: ~60 `useEffect` data fetches via server actions with spinners instead of `async page.tsx` + `<Suspense>`.
- Suggested fix: Move data to async Server Components, pass `initialData` props, keep `'use client'` only for editors/calendars/dnd.

#### W36 — React `setState` in effects, unstable keys, unescaped i18n entities
- File path: `src/app/profile/builder/BuilderClient.tsx:102-105`, `ClassicTemplate.tsx:41-46`, `components/dashboard/DashboardMetrics.tsx:60`, `ShareDialog.tsx:167`, `SwotShareClient.tsx:76,79`, `DashboardShell.tsx:59`, `phrases.ts:147,250,365,559-560,608,626,653,735,859-860`
- Description: Derived theme/lang set in `useEffect` (flash); `key={idx}` on reorderable lists; `t('...&apos;...&quot;...')` double-escapes (React already escapes; correct form is `t("You're on the list!")` as in `SettingsClient:260`).
- Suggested fix: Derive during render/`useMemo`/`useSyncExternalStore`; stable `key={id}`; replace `&apos;/&quot;/&amp;` with raw characters in keys.

---

### 🔵 Info (improvements)

#### I1 — Redundant single-column indexes alongside unique constraints
- File path: `prisma/schema.prisma`
- Line numbers: 214, 246, 335, 367, 458, 888-889, 932-933, 763
- Description: `@@index([contentId/strategyId/documentId/profileId])` duplicates the leading column of `@@unique` on the same fields; `SystemSetting @@index([key])` duplicates `@unique(key)`.
- Suggested fix: Drop redundants or document why the planner needs them.

#### I2 — `PublishLog` `SetNull` history preservation is correct — keep as pattern
- File path: `prisma/schema.prisma:602,604,606`
- Description: Content/account/workspace deletions preserve publish history. Positive example.
- Suggested fix: No change; apply the same pattern to audit logs and comments.

#### I3 — `MediaFile.purpose String? @default("document")` is contradictory
- File path: `prisma/schema.prisma:652`
- Description: Nullable with a default.
- Suggested fix: Make required with default.

#### I4 — `ProjectItem.type` has no DB-level enum/check
- File path: `prisma/schema.prisma:941`
- Description: Invalid `type` reaches DB; `portfolio.ts:400-403` silently coerces to `external_link`, losing intent (e.g. `ProjectManager:83 type:'external'`).
- Suggested fix: DB check constraint or enum plus app-side union type and `crypto.randomUUID()` temp IDs.

#### I5 — Platform brand colors inline (acceptable but should be constants)
- File path: `src/components/platform-icons.tsx:9-14,78-79`, `PlatformSelector.tsx:4-9`, `post-studio/previews/*`, `marketing/Hero.tsx:18`, `FinalCta.tsx:16`, `(auth)/layout.tsx:17`
- Description: Instagram/Facebook/X/LinkedIn hexes and marketing glows are inline.
- Suggested fix: Extract `PLATFORM_COLORS` constants; use `color-mix(var(--color-primary) ...)` for glows.

#### I6 — `getHolidaysForCountry` is intentionally public — document it
- File path: `src/lib/actions/calendar.ts:329`
- Description: No auth but returns static holiday data only.
- Suggested fix: Add a comment marking it intentionally public.

#### I7 — Calendar `firstDay:0` vs Arabic week start; RTL popover untested
- File path: `src/components/CalendarView.tsx:681-721`
- Description: Sunday hardcoded; Arabic norm is Saturday; `dayMaxEventRows:4` popover RTL untested.
- Suggested fix: `firstDay: lang === 'ar' ? 6 : 0`; RTL-test the `+n more` popover.

#### I8 — Double `findMany` + `count` with same filter in billing usage
- File path: `src/lib/actions/billing.ts:64-72`, `campaign.ts:89-98`, `content-library.ts:43-60`
- Description: Loads rows to count in JS instead of `count`/`groupBy`; sequential queries that could be `Promise.all`; unbounded lists without pagination.
- Suggested fix: Use aggregations, parallelize, paginate.

#### I9 — `mapContentUpdate` silently drops unknown keys
- File path: `src/lib/actions/content-workflow.ts:38-51`
- Description: Caller typos are ignored with no error.
- Suggested fix: Validate/throw on unknown keys.

#### I10 — OAuth initiator routes lack auth (low exploitability, still harden)
- File path: `src/app/api/auth/meta/route.ts:6`, `x/route.ts:6`, `tiktok/route.ts:6`
- Description: No `getCurrentUser`/workspace check on the initiator; callback correctly requires owner. Exploit needs victim interaction but probes are possible.
- Suggested fix: `requireUser()` + `requireWorkspaceAccess` on initiators.

---

### 📋 Missing/Incomplete Features

#### M1 — Portfolio services section is a static stub
- File path: `src/components/portfolio/templates/ClassicTemplate.tsx:542`
- Description: Renders `Services coming soon.` / `سيتم إضافة الخدمات قريباً` with no editor or data rendering.
- Suggested fix: Implement services CRUD in the builder or hide the section when empty.

#### M2 — Publishing tab is a waitlist gate, not a feature
- File path: `src/app/settings/SettingsClient.tsx:858,870-896,95-98,245-265`, `src/lib/actions/settings.ts:7-55`
- Description: Hero `Coming Soon` badge plus Early Access email form → `joinPublishingWaitlist`. The table is created ad-hoc via raw SQL (`CREATE TABLE IF NOT EXISTS publishing_waitlist`), not in Prisma schema/migrations; no unique on email (duplicates), no rate-limit (spam); PII email is `console.log`d.
- Suggested fix: Finish publishing or remove the tab; add a real `PublishingWaitlist` Prisma model with unique email + rate limit; remove PII logging.

#### M3 — Referrals actions are stubs returning `[]`/`0`
- File path: `src/lib/actions/referrals.ts:44-52`
- Description: `getReferrals`/`getReferralCount` return empty while UI silently shows zero.
- Suggested fix: Implement or remove and mark TODO explicitly.

#### M4 — Strategy presence/collaborators is stubbed
- File path: `src/components/strategy-studio/StrategyStudio.tsx:130`
- Description: Comment states presence is no longer updated; collaborators list stays empty while UI (`presenceNames.slice(0,3)`) still renders.
- Suggested fix: Wire `useRealtime.ts` or remove the UI.

#### M5 — Dead i18n keys signal unshipped features
- File path: `src/lib/i18n/phrases.ts:616,861`
- Description: `Notifications (coming soon)`, `Switch to Arabic (coming soon)` are dead keys for unshipped notifications/AR toggle.
- Suggested fix: Implement or drop the keys.

#### M6 — `InviteMemberModal` is intentionally unwired dead code
- File path: `src/components/members/InviteMemberModal.tsx:1-68`
- Description: Header comment says intentionally not wired. `TeamPage` uses `CreateMemberModal` instead; `inviteMember` never sends email.
- Suggested fix: Wire behind a feature flag with Resend delivery, or delete to avoid confusion.

#### M7 — Portfolio `Publish` button is autosave alias (no draft distinction)
- File path: `src/app/profile/builder/BuilderClient.tsx`, `src/lib/actions/portfolio.ts`
- Description: `handlePublish` calls the same `updatePortfolio`; `isPublished` defaults `true` so it works today, but there is no draft/preview distinction. If the default ever flips, all portfolios 404.
- Suggested fix: Handle `isPublished` explicitly or remove the Publish button.

#### M8 — Project `isPublished` filtering inconsistent on public routes
- File path: `src/app/u/[username]/page.tsx:27,32` vs `src/app/u/[username]/projects/[slug]/page.tsx:8,24`
- Description: Parent filters `isPublished:true`; project detail does not. Drafts are enumerable.
- Suggested fix: Apply the same `isPublished:true` filter consistently (see C23).

---

### 🔒 Security Concerns

> Consolidated from the auth matrix above. Ordered by fix priority.

1. **P0 — Admin surface is unauthenticated** (`src/lib/actions/admin.ts:125,148,252,297,321,335,448,486,506,530,555,636`): PII dump, plan forgery with client-supplied `adminId`, arbitrary user delete with cascade wipe. Fix: `requireUser()` + `isAdminUser()` on every export; derive `adminId` from session.
2. **P0 — Cron fail-open + webhook bypass** (`api/cron/*:8-11`, `api/webhooks/meta:37-45`): mass downgrade/publish triggers and unsigned event processing. Fix: fail closed, `timingSafeEqual`, required signatures.
3. **P0 — Public data leakage** (`api/public-content:20-41`, `shared-links:69`, `PublicCalendarView:68-70`, `content-shares:94`, `strategy-shares:96,124`, `planning-documents:275,283`, `swot:70`, `mediaFile:57`, `u/.../projects/[slug]:8,24`): non-published statuses, internal user IDs, review notes, tokens, paths, version history, drafts. Fix: status allowlists, field whitelists, slug/share-token binding, `isPublished` filters.
4. **P0 — Secret handling** (`publishing.ts:20-32` returns OAuth tokens; `auth.ts:19-30` plaintext session tokens; `auth.ts:7-9` JWT dev fallback): DB leak equals hijack; forgeable tokens. Fix: never return secrets; store `SHA-256(token)`; throw when `JWT_SECRET` missing in production.
5. **P1 — IDORs and privilege confusion** (`subscriptions:176 cancel`, `subscriptions:44 plan info`, `media.ts:53 delete`, `mediaFile.ts:33 userId`, `portfolio.ts:301,536,582 ownership`, `members.ts:74 owner→manager alias`, `workspace.ts:231 status escalation`, `publishing.ts:115,138,385`, `strategy.ts:248 snapshot`, `calendar.ts:41 industry probe`, `billing.ts:217,252 enumeration/pollution`): Fix with per-resource `requireWorkspaceAccess` at the correct minimum role and ownership checks.
6. **P1 — Session/password lifecycle** (no `deleteAllSessions` on password reset/change/member-reset in `auth.ts:150-175`, `settings.ts:130-132`, `members.ts:262`; unverified emails get full access in `auth.ts:78`; 6-vs-8 char policy split; no login rate-limit): Fix with revocation on credential change, verification gating for sensitive actions, unified ≥10-char policy, 5/min rate limit.
7. **P1 — Invite token lifecycle** (`members.ts:262,317-330,346-379`): no expiry, leaked via member list, email-only fallback acceptance, forced attach of existing users without consent. Fix: expiring `randomBytes` tokens, strip from list, require token for acceptance, invite-accept for existing users.
8. **P2 — Cookie/header hardening** (`actions/auth.ts:27-43`, `workspace.ts:214-218`, `api/auth/*`, `middleware.ts:56-64`, `api/health:24`, `payments/webhook:9-13`): JS-readable `is_admin` trusted by middleware; unsigned `active_workspace`; unconditional `secure:true` breaking localhost; health leaks `error.message`; HMAC uses `===` without replay/amount checks. Fix: `httpOnly` admin flag or server derivation, signed workspace cookie, env-gated `secure`, generic health errors, `timingSafeEqual` + amount verification + nonce cache.

---

### ⚡ Performance Issues

1. **Admin/OOM aggregations in JS** (`admin.ts:128,135-138,156,174-177,352-372,555-593,648-744`; `billing.ts:79-96`; `subscriptions.ts:125-134`; `analytics.ts:61-73`; `campaign.ts:89-98`): Entire tables (up to 200k rows) loaded to filter/sum/count in JS, including `mediaUrls` arrays and a `length*2` MB storage estimate. Fix: DB `count`/`_sum`/`groupBy` with `where/skip/take`.
2. **Missing route loading states** (only `app/loading.tsx`, `workspace/loading.tsx`, `workspace/[id]/loading.tsx` exist; ~70 routes without): full-page blank during server fetch. Fix: per-segment `loading.tsx` with `Skeleton`.
3. **Missing Suspense islands** (only 2 correct `next/dynamic` uses in `ShareStrategyClient:5`, `StrategyStudio:4`; `Suspense` only around auth `useSearchParams`): heavy islands (`CalendarView`, `PostStudio`, `PlanningSheet`, `StrategyLibrary`) block. Fix: `<Suspense fallback={<Skeleton/>}>` around data islands.
4. **Heavy client bundles loaded statically** (`CalendarView:1,8-11` FullCalendar ~200KB + share `PublicCalendarClient:11-14`; `StrategyEditor:1,4-23` 15 Tiptap extensions; `marketing/Navbar:6` framer-motion; `firebase/app` via `lib/firebase:1`, `useFCM:3`, `FcmInitializer:1`): Fix: `next/dynamic(ssr:false)` for calendars/editors, lazy Tiptap Table/CodeBlock extensions, `framer-motion/lazy`, dynamic firebase import only when permission granted.
5. **62 `<img>` without `next/image`** (Calendar, strategy, portfolio, builder, share, workspace, post-studio, members, tasks): no `images.remotePatterns/formats` in `next.config.ts:1-7`. Fix: `next/image` with `fill`/`sizes` for cards/covers and fixed sizes for avatars/logos; add Cloudinary/Supabase patterns + AVIF/WebP; `compress:true`, `poweredByHeader:false`, `optimizePackageImports`.
6. **Client waterfalls** (`CalendarView`, `StrategyLibrary:110`, `StrategyStudio:124`, `ContentLibrary:43`, `FilesLibrary:111`, `TasksPage:77`, `WorkspaceManager:200`, `BuilderClient:102`, `AdminPageClient:101` via `useEffect` + server actions): Fix: async Server Components with `initialData` props; `'use client'` only for editors/calendars/dnd.
7. **53 `console.*` in production** (`BuilderClient:560,943,947,987,991,1068,1184,1268,1319,1781`, `AdminPageClient:95,140,151,181,234,271`, API webhooks/cron `console.log` with payloads, `settings.ts:35` PII email log, `useFCM:29` payload log): noisy, leaks PII/event internals. Fix: `eslint no-console` (allow structured server `logger` only), strip `console.log` pre-deploy.

---

### Console errors known

- **ProjectPageDetail date/duration rendering** (`src/components/portfolio/templates/ClassicTemplate.tsx:314-331`, duplicated at 336, 411-413): `formatExpDate` does `monthNames[parseInt(month)-1]` with no validation — `"2024"` or `"2024-13"` renders `undefined 2024`; `calcDuration` masks negative `end<start` as `Less than a month`, and `Invalid Date` yields `NaN yrs NaN mos`. No `isNaN` guard. There is no literal “negative timestamp” string in the codebase; this NaN/undefined-date plus masked-negative-duration behavior is the documented warning. Suggested fix: regex-validate `YYYY-MM`, guard `isNaN`, return `''` on invalid, extract shared `lib/portfolio-dates.ts` with vitest coverage (correct example to copy: `CalendarPostDrawer:84`, `lib/content/workflow:38`).
- **Other known console output:** 53 `console.log/error/warn` hits listed in W35/P7 (FCM payloads, waitlist PII email, webhook/cron event dumps, builder `console.error(err)` ×10, admin load failures). Suggested fix: structured logger, remove payload/PII logs.

---

### Audit method note

- Read `package.json`, `next.config.ts`, `prisma/schema.prisma` (988 lines), `src/` tree, all `src/lib/actions/*.ts` (31 modules), all `src/app/api/**/route.ts` (22 routes), `src/middleware.ts`, auth/permission modules, portfolio builder chain, settings chain, share/public routes, i18n dictionary/phrases/provider, calendar/planning/members/content flows.
- Verified by direct read: `src/middleware.ts:27-67` (no auth enforcement, trust of `is_admin` cookie), `src/lib/actions/settings.ts:27-35` (`crypto.randomUUID()` without import + raw SQL + PII log), `src/components/portfolio/templates/ClassicTemplate.tsx:314-331` (date bug), `src/app/u/[username]/projects/[slug]/page.tsx:8,24` (no `isPublished`), `src/app/loading.tsx` + `workspace/loading.tsx` + `workspace/[id]/loading.tsx` as the only loading boundaries, `src/app/error.tsx` as the only error boundary, 62 `<img>` hits, 53 `console.*` hits, 15 coming-soon/waitlist/save-first hits.
- Line numbers refer to the current working-tree files at audit time and may shift by a few lines after formatting.
