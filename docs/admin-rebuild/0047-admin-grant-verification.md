# 0047 — Platform Admin Grant: Verification Report

**Date:** 2026-08-04
**Target user:** abdulrhmanhassanisc@gmail.com
**Migration:** `supabase/migrations/0047_platform_admin_grant.sql`

---

## 1. How admin detection works

The current admin panel (single page at `/admin`) authorizes users through one
function: `isAdminUser(userId)` in `src/lib/actions/admin.ts`.

It runs with the **service-role client** (`createAdminClient()`) and checks two
sources:

1. **`public.profiles.is_admin = true`** — the profiles table queried by user id.
2. **`auth.users.raw_user_meta_data.is_admin = true`** — read via
   `supabase.auth.admin.getUserById()` (fresh from the DB on every call, never
   from a cached JWT).

If either returns true, the user is treated as a Platform Admin.

The old admin system (`platform_admins` table, `is_platform_admin()` RPC) was
fully removed by `supabase/admin-panel-complete-reset.sql` and is **not** used
by the new page.

Every admin entry point calls `isAdminUser()`:

| Entry point | File | Behavior when not admin |
|---|---|---|
| `/admin` page | `src/app/(dashboard)/admin/page.tsx` | Redirects to `/workspace` |
| `GET/PUT/DELETE /admin/api/[...path]` | `src/app/(dashboard)/admin/api/[...path]/route.ts` | 401/403 JSON |
| Sidebar "Admin" link | `src/components/Sidebar.tsx` (via `DashboardShell.tsx`) | Link hidden |

---

## 2. What was changed

### New file: `supabase/migrations/0047_platform_admin_grant.sql`

Idempotent migration (safe to run multiple times). It:

1. **Ensures the `profiles` table exists** with `display_name`, `avatar_url`,
   `is_admin`, `created_at` — the table is referenced by existing app code
   (`members.ts`, `admin.ts`) but was never created by a prior migration, so
   this works whether it already existed or not. Existing tables are untouched
   (only missing columns are added).
2. **RLS setup for `profiles`**: enables RLS and adds a SELECT policy for
   authenticated users (only if missing), matching how member lists are already
   read with the session client. Does not remove or alter any existing policy.
3. **Grants `profiles.is_admin = true`** to the user with the target email
   (inserts the row if missing; `ON CONFLICT` update otherwise).
4. **Sets `raw_user_meta_data.is_admin = true`** on `auth.users` for the target
   email — covers the second detection path.

No other user is modified. The email exists only in the migration (a one-time
data/configuration script), not in any UI component.

### No application code changes required

The auth system already integrates admin detection (`isAdminUser`) into the
page, API routes, and sidebar. Granting the database flags is sufficient.

---

## 3. How to apply

Run `supabase/migrations/0047_platform_admin_grant.sql` in the Supabase SQL
Editor (or apply it via your migration tooling as usual).

## 4. How to verify

```sql
-- Both should return 1 row with is_admin = true:
select p.id, u.email, p.is_admin
from public.profiles p
join auth.users u on u.id = p.id
where u.email = 'abdulrhmanhassanisc@gmail.com';

select id, email, raw_user_meta_data->>'is_admin' as is_admin
from auth.users
where email = 'abdulrhmanhassanisc@gmail.com';
```

End-to-end:

1. Log out, then log in as abdulrhmanhassanisc@gmail.com at `/login`.
2. Open `/admin` — the page renders (non-admins get redirected to `/workspace`).
3. The **Admin** link is visible in the left sidebar.
4. Open a user's drawer (View) — edit name/email/plan and save; the change
   persists (PUT endpoint allowed).
5. Delete a user — the confirmation dialog completes the deletion
   (DELETE endpoint allowed).
6. Confirm other users still cannot access `/admin` (redirect) and see no
   Admin link.
