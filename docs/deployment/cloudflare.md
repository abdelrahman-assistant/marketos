# Deploying MarketOS to Cloudflare Workers

MarketOS is a **Next.js 16 (App Router)** application deployed to **Cloudflare Workers** using the official [OpenNext Cloudflare adapter](https://opennext.js.org/cloudflare) (`@opennextjs/cloudflare`) and **Wrangler CLI**.

This replaces the standard Node.js `next start` deployment. The app runs on Cloudflare's `workerd` runtime.

> **Architecture note:** Next.js 16's `proxy.ts` (middleware) always compiles to the Node.js runtime, which Cloudflare does not support yet. The previous `src/proxy.ts` (Supabase session guard) was therefore removed and replaced with server-component guards in `src/lib/supabase/guards.ts` (`requireUser()` in `src/app/(dashboard)/layout.tsx`, `redirectIfAuthenticated()` in `src/app/(auth)/layout.tsx`). Session refresh happens per-request via `supabase.auth.getUser()` in these guards — same behavior, Cloudflare-compatible.

## Prerequisites

- Node.js 20+
- A Cloudflare account (free tier is sufficient)
- A Supabase project (this app's database/auth)

## 1. Install Wrangler

```bash
npm install -g wrangler
```

The project also pins `wrangler` as a devDependency (used by the npm scripts below), so the global install is only needed for the `wrangler login` / `wrangler secret` commands.

## 2. Login

```bash
wrangler login
```

This opens a browser window to authorize Wrangler with your Cloudflare account.

## 3. Configure environment variables

### Build-time variables (`NEXT_PUBLIC_*`)

These are **inlined into the bundle at build time** by Next.js and must be present in `.env.local` (or your CI build variables) when running the build:

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable key (anon-role, browser-safe) |
| `NEXT_PUBLIC_APP_URL` | yes | Canonical app URL |
| `NEXT_PUBLIC_APP_NAME` | optional | Brand name (falls back to defaults in code) |
| `NEXT_PUBLIC_SITE_URL` | optional | Used by share pages / auth redirects |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | optional | Cloudinary unsigned uploads |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | optional | Cloudinary upload preset |
| `NEXT_PUBLIC_NARA_ROUTER_URL` | optional | AI router base URL |

### Runtime variables (secrets)

These are read **server-side at runtime** and must NOT be hardcoded. Set them as Worker secrets (never commit them):

```bash
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler secret put CRON_API_KEY
```

| Variable | Required | Notes |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Admin actions, cron routes (keep server-side only) |
| `CRON_API_KEY` | when using cron | Guards `/api/cron/*` routes |
| `META_APP_ID` | when using Meta publishing | Facebook app id |
| `META_APP_SECRET` | when using Meta publishing | Facebook app secret |
| `META_API_VERSION` | when using Meta publishing | Meta Graph API version |
| `PAYMOB_API_KEY` | when using Paymob | Payment gateway |
| `PAYMOB_HMAC_SECRET` | when using Paymob | Webhook signature secret |
| `PAYMOB_INTEGRATION_ID` | when using Paymob | Payment integration |
| `PAYMOB_IFRAME_ID` | when using Paymob | Checkout iframe id |

`wrangler secret put` values are encrypted and cannot be read back — the safest option. You can also add them in the Cloudflare dashboard (Workers → your worker → Settings → Variables and Secrets).

### Local preview

For `npm run preview`, runtime secrets are read from `.dev.vars` (gitignored):

```
# .dev.vars
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Build-time `NEXT_PUBLIC_*` values are read from `.env.local` automatically during the build.

## 4. Build and preview locally (workerd runtime)

```bash
npm run preview
```

This runs the Cloudflare build and serves the app locally in the `workerd` runtime on `http://localhost:8787` — the closest simulation of production. Verify:

```bash
curl -I http://localhost:8787/
curl -I http://localhost:8787/login
curl -I http://localhost:8787/workspace   # unauthenticated -> redirected to /login
```

## 5. Deploy to production

```bash
npm run deploy
```

Equivalent to:

```bash
opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

This builds the Next.js app, transforms it into a Worker bundle with OpenNext, and uploads it to Cloudflare. The worker is deployed to `https://marketos.<your-subdomain>.workers.dev`.

### Custom domain (recommended)

Either run `npx wrangler deploy` and add a route/domain in the Cloudflare dashboard (Workers → marketos → Settings → Domains & Routes), or add a `routes` section to `wrangler.jsonc`:

```jsonc
"routes": [
  { "pattern": "marketos.com", "custom_domain": true }
]
```

Then re-deploy with `npm run deploy`.

### Cron triggers (if used)

The cron endpoints (`/api/cron/publish`, `/api/cron/check-expired`) can be invoked via the Cloudflare dashboard or by adding triggers to `wrangler.jsonc`:

```jsonc
"triggers": {
  "crons": ["*/15 * * * *"]
}
```

## 6. Verify deployment

1. `curl -I https://<your-worker>.workers.dev/` → expect `200` and Cloudflare headers (`cf-ray`).
2. Open the app in a browser and log in — Supabase auth must work end-to-end.
3. Visit `/workspace` while logged out → must redirect to `/login`.
4. Run one server action (e.g., create a workspace) and confirm the database row appears.
5. Check the worker dashboard → Logs for `200 OK` and no exceptions; enable the "Logs" tab via the dashboard if `observability` is on (already enabled in `wrangler.jsonc`).

## Updating a deployment

```bash
npm run deploy
```

Environment variables set via `wrangler secret put` / dashboard survive re-deploys. If you manage runtime vars inside `wrangler.jsonc`, deploy with:

```bash
opennextjs-cloudflare deploy -- --keep-vars
```

## Project configuration files

- `wrangler.jsonc` — Worker config: `main: .open-next/worker.js`, assets from `.open-next/assets`, `nodejs_compat` flag, compatibility date.
- `open-next.config.ts` — OpenNext Cloudflare adapter configuration (caching, overrides).
- `package.json` scripts:
  - `deploy` — Cloudflare build + deploy
  - `preview` — Cloudflare build + local workerd preview
  - `cf:build` — build only (CI)
  - `cf:typegen` — generate `cloudflare-env.d.ts` types

## Troubleshooting

- **`Node.js middleware is not currently supported`** — the build found a `proxy.ts`/`middleware.ts`. Remove it and use server-component guards (see architecture note above).
- **Missing `NEXT_PUBLIC_*` values in the deployed bundle** — they are inlined at build time; ensure they exist in `.env.local` or CI build variables.
- **`wrangler login` issues in headless CI** — use `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` environment variables instead.
