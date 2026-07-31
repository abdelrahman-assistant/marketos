# Sprint D — Logging & Secrets Audit (Production Readiness)

## 1. Failure Audit Logging

Every critical admin mutation now wraps its body in try/catch and on failure calls `AuditService.logError(supabase, action, targetType, targetId, e, metadata, user.id)` (writes `console.error` + an audit row `error.<action>` with `error.message.slice(0, 1000)`), then rethrows.

Covered actions:
- `admin-settings.ts`: `saveGeneralSetting` (`update_setting`), `resetPlatformData` (`reset_platform_data`)
- `admin-members.ts`: `transferWorkspaceOwnership` (`transfer_ownership`)
- `admin-subscriptions.ts`: `adminChangePlan`, `adminCancelSubscription`, `adminReactivateSubscription`
- `admin-publishing.ts`: `retryPublishing`, `retryBulkPublishing`, `cancelPublishing`, `cancelBulkPublishing`
- `admin.ts`: all 7 read functions now `console.error` instead of silent `catch {}`
- `admin-ai-usage.ts`: `getUserById` fallback logs errors (was silent `catch {}`)

Removed: `admin-audit-wrapper.ts` (unused helper — direct try/catch approach used instead).

## 2. Secrets Audit — Result: PASS

Checked every secret env var usage:
- `PAYMOB_API_KEY`, `PAYMOB_HMAC_SECRET`, `PAYMOB_INTEGRATION_ID`, `PAYMOB_IFRAME_ID` — only in `src/lib/payments/paymob.ts` + `src/app/owner/settings/page.tsx` (server page, gated by `requirePlatformAdmin` + OwnerShell)
- `META_APP_ID`, `META_APP_SECRET` — only in `src/lib/meta/oauth.ts`, imported solely by server API routes (`/api/auth/meta`, `/api/payments/...`)
- `RESEND_API_KEY` — only in server actions (system-health checks)
- No `NEXT_PUBLIC_*` variable carries a secret; all `NEXT_PUBLIC_*` are public-safe (Supabase URL/publishable key, Cloudinary cloud name/preset, site URL, app name)
- `src/lib/ai/nara.ts` uses `NEXT_PUBLIC_NARA_ROUTER_URL` — public URL only, no key

Note (pre-existing, accepted): `/owner/settings` passes Paymob `apiKey`/`hmacSecret` as `initialConfig` to `OwnerSettingsClient`. Page is admin-only and gated; admin needs to view/edit these values. No masking implemented.

## 3. Verification

- `npx tsc --noEmit` — clean
- RPC return shapes (0032 migration) verified against JS mapping: `admin_get_ai_stats` (total/today/month_generations, active_ai_users, active_ai_workspaces, total_workspaces, most_used_model, most_used_model_count), `admin_get_ai_top_users` (user_id, total_generations), `admin_get_ai_top_workspaces` (workspace_id, workspace_name, total_generations) — all match.
