# NOTIFICATION SYSTEM AUDIT REPORT

> Project: PortfolioHub
> Scope: in-app notifications, email, push, real-time, security, performance
> Method: static code + migration review (no runtime assumptions)

---

### 1. OVERALL STATUS

**PARTIALLY EXISTS**

There is a working **in-app notification subsystem** (DB table + server actions + a UI page with polling and an unread badge), but it is narrow:
- Only **one trigger** exists (publishing queue results).
- **No email**, **no push**, **no websocket/SSE** (frontend polls every 60s).
- No per-item "mark as read", no delete, no cleanup, no templates, no retry.

---

### 2. WHAT'S WORKING ✅

- **DB table + RLS + index** exist (`supabase/migrations/0050_notifications.sql`).
- **Server actions** implemented (`src/lib/actions/notifications.ts`):
  - `createNotification` (insert)
  - `getNotifications` (list, newest-first, capped)
  - `getUnreadNotificationsCount`
  - `markAllNotificationsRead`
- **Frontend page** (`src/app/(dashboard)/notifications/page.tsx` + `NotificationsClient.tsx`):
  - Lists notifications, styles by type (info/success/warning/error).
  - "Mark all read" button.
  - Auto-refresh via **polling every 60s** (`NotificationsClient.tsx:37-40`).
  - Empty state.
- **Unread badge** rendered in the main sidebar nav (`src/components/Sidebar.tsx:111-117`), fed by `DashboardShell.tsx:56` → `getUnreadNotificationsCount`.
- **One real trigger**: publishing queue calls `notify()` → `createNotification` for publish success/error (`src/lib/publishing/queue.ts:99-106`, invoked inside `processPublishingQueue`).
- **Security baseline is correct**: `notifications_select` policy restricts reads to `user_id = auth.uid()` (`0050_notifications.sql:17-21`), so a user cannot read another user's notifications.

---

### 3. WHAT'S MISSING ❌

**Existence check**
- ❌ Email notifications — none. No SendGrid/Resend/SMTP integration in code (only referenced in `privacy/page.tsx:172` and a TODO comment in `members.ts:137`).
- ❌ Push notifications — none.
- ❌ Real-time (websocket/SSE) — none; only 60s polling.
- ❌ Per-notification "mark as read" — only "mark **all** read".
- ❌ Delete single notification — RLS allows it but no action/UI exists.
- ❌ Notification templates — content is hardcoded at each call site.
- ❌ Retry/queue for failed inserts — `createNotification` only `console.error`s on failure.
- ❌ Cleanup/archiving strategy for old notifications.

**Triggers** (only publishing results currently notify):
- ❌ Workspace invites / member joined
- ❌ Content approved / rejected / commented
- ❌ Plan changes / subscription events
- ❌ Admin announcements (admin notifications page is a stub: `src/app/(admin)/admin/notifications/page.tsx`)

**REST API**
- ❌ `GET /notifications`, `POST /notifications`, `PATCH /notifications/:id/read`, `DELETE /notifications` — **none exist**. All access is via Next server actions only.

**UX**
- ❌ A second, **non-functional** bell exists in `WorkspaceHeader.tsx:234-237` labeled "Notifications (coming soon)".
- ❌ Cross-workspace aggregation — badge/count are scoped to the *current* workspace only.

---

### 4. BUGS & ISSUES ⚠️

1. **Spoofable insert RLS policy** — `supabase/migrations/0050_notifications.sql:23-32`
   - Problem: the `notifications_insert` policy is `user_id = auth.uid() OR workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid())`. The second branch does **not** constrain `user_id`, so any workspace member can insert a notification addressed to **any other user** (forgery/spoofing). In practice all inserts currently go through the service-role client (`createNotification` uses `createAdminClient()`), which bypasses RLS, so the live path is safe today — but the policy is a latent privilege-escalation hole if any client-side insert is ever added.
   - Severity: **MEDIUM**

2. **No `read_at` timestamp** — `0050_notifications.sql:3-13`
   - Problem: schema stores only an `is_read` boolean. Requirement/spec asks for `read_at`; it is absent, so read time cannot be shown or analyzed, and "mark all read" cannot record *when*.
   - Severity: **MEDIUM**

3. **No pagination beyond 50 items** — `src/lib/actions/notifications.ts:40-52`
   - Problem: `getNotifications` hard-codes `limit = 50` with no `offset`/cursor. Users with >50 notifications cannot see older ones.
   - Severity: **MEDIUM**

4. **Clicking a notification does not mark it read** — `NotificationsClient.tsx:97-104`
   - Problem: the "View →" link navigates away but never sets `is_read`. Combined with missing per-item mark-as-read, the only way to clear unread state is "Mark all read".
   - Severity: **LOW**

5. **Dead/duplicate bell in workspace header** — `src/components/workspace/WorkspaceHeader.tsx:234-237`
   - Problem: a second bell button is rendered but is a no-op "coming soon" placeholder, while the real one is in the sidebar. Confusing UX / two sources of truth.
   - Severity: **LOW**

6. **Silent failure on insert** — `src/lib/actions/notifications.ts:37`
   - Problem: `createNotification` swallows insert errors with `console.error` and returns `void`. A failed publish-result notification is invisible to operators; no retry, no dead-letter.
   - Severity: **LOW**

7. **`user_id` has no FK to `auth.users`** — `0050_notifications.sql:6`
   - Problem: column is `UUID NOT NULL` with no `REFERENCES auth.users`. Orphan rows are prevented only by app-level cleanup (`deleteUser` calls `deleteBy('notifications','user_id',userId)`), not by the DB.
   - Severity: **LOW**

8. **Per-workspace scoping can hide notifications** — `notifications.ts:40-65`, `DashboardShell.tsx:56`
   - Problem: `getNotifications`/`getUnreadNotificationsCount` filter by `workspace_id`. A user belonging to multiple workspaces only sees notifications for the active workspace, and the sidebar badge under-counts.
   - Severity: **MEDIUM**

---

### 5. DATABASE SCHEMA FOUND

`supabase/migrations/0050_notifications.sql` (verbatim):

```sql
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'error', 'warning')),
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- policies: notifications_select (user_id = auth.uid())
--           notifications_insert (user_id = auth.uid() OR workspace member)
--           notifications_update (user_id = auth.uid())
--           notifications_delete (user_id = auth.uid())

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications(user_id, is_read, created_at DESC);
```

Observations:
- ✅ Index covers the unread-count and list queries (`user_id, is_read, created_at DESC`).
- ❌ No index on `read_at` (column doesn't exist).
- ❌ No `updated_at`, no `read_at`.
- ❌ No cleanup job / TTL.

---

### 6. API ENDPOINTS FOUND

No REST endpoints. Only Next.js **server actions**:

| Action | File | Auth |
|---|---|---|
| `createNotification` | `src/lib/actions/notifications.ts:18` | service-role client (admin) |
| `getNotifications(workspaceId, limit=50)` | `src/lib/actions/notifications.ts:40` | `requireUser()` |
| `getUnreadNotificationsCount(workspaceId)` | `src/lib/actions/notifications.ts:54` | `requireUser()` |
| `markAllNotificationsRead(workspaceId)` | `src/lib/actions/notifications.ts:67` | `requireUser()` |

There is **no** `GET /notifications`, `POST /notifications`, `PATCH /notifications/:id/read`, or `DELETE /notifications`.

---

### 7. TECH STACK USED

- **Database:** Supabase Postgres (`public.notifications`)
- **Real-time method:** Polling via `setInterval(..., 60000)` in `NotificationsClient.tsx:37-40` (no websocket / SSE / Supabase Realtime for notifications)
- **Email service:** **None** (Resend mentioned only in `privacy/page.tsx` and a TODO in `members.ts`)
- **Push service:** None
- **Auth/RLS:** Supabase Auth + RLS policies

---

### 8. RECOMMENDATIONS (priority order)

1. **[MEDIUM] Fix the insert RLS policy** (`0050_notifications.sql:23-32`) — change the workspace-member branch to also require `user_id IN (SELECT user_id FROM workspace_members WHERE workspace_id = ...)`. Prevents notification forgery before any client-side insert path is added.
2. **[MEDIUM] Add `read_at timestamptz`** column + a `markNotificationRead(id)` server action + wire it into the "View →" link. Users expect individual read tracking.
3. **[MEDIUM] Add pagination** to `getNotifications` (cursor/offset) so histories >50 are browsable.
4. **[MEDIUM] Aggregate across workspaces** (or clearly scope) so the unread badge reflects all of a user's notifications, not just the active workspace.
5. **[LOW] Replace the dead `WorkspaceHeader` bell** with a link to `/notifications` (reuse the sidebar badge), or remove it to avoid a second source of truth.
6. **[LOW] Make `createNotification` observable** — return/throw on failure or push to a retry/dead-letter table instead of `console.error`.
7. **[LOW] Add `user_id REFERENCES auth.users`** (or document why omitted) for referential integrity.
8. **[MEDIUM] Expand triggers** — generate notifications for invites, content approval/rejection, plan changes, and admin announcements (admin page is currently a stub).
9. **[MEDIUM] Implement email notifications** (Resend is already named in privacy policy) for key events, with unsubscribe handling, if product requires it.
10. **[LOW] Optional: switch polling → Supabase Realtime** (`postgres_changes` on `notifications` for `user_id = auth.uid()`) for instant delivery and to drop the 60s refresh.

---

### 9. ESTIMATED EFFORT TO FIX

- **Quick fixes (< 1 hour):**
  - Remove/fix the duplicate `WorkspaceHeader` bell (#5).
  - Add `read_at` column + `markNotificationRead` action + link wiring (#2 minimal).
  - Make `createNotification` return its error (#6).

- **Medium fixes (1–4 hours):**
  - Harden insert RLS policy (#1).
  - Pagination for `getNotifications` (#3).
  - Cross-workspace unread aggregation (#4).
  - Per-item mark-as-read UX (#2 full).
  - Add more event triggers (invites, approvals, plan changes) (#8).

- **Large implementations (> 4 hours):**
  - Email notification service + templates + unsubscribe + tracking (#9, but only if required).
  - Real-time delivery via Supabase Realtime replacing polling (#10).
  - Admin announcement/notification composer (replace the stub) (#8 admin side).
  - Retry/dead-letter infrastructure for failed notification delivery (#6 full).
  - Cleanup/archiving job for old notifications (new).

---

*Audit basis: `supabase/migrations/0050_notifications.sql`, `src/lib/actions/notifications.ts`, `src/lib/publishing/queue.ts`, `src/app/(dashboard)/notifications/*`, `src/components/Sidebar.tsx`, `src/components/DashboardShell.tsx`, `src/components/workspace/WorkspaceHeader.tsx`, `src/app/(admin)/admin/notifications/page.tsx`. No code was executed; findings are from static review only.*
