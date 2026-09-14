# MarketOS — Current MVP Production Audit

> Source of truth: actual repository inspected. No files modified. No services invented. Estimates are labeled as **(estimate)** with basis.

## 1. Executive Summary

MarketOS today is a **Next.js monolith** (`next@16.2.12`, `react@19.2.4`, `node:20-alpine`) with `output: "standalone"`. One process (`node server.js`) serves SSR pages, API routes (`src/app/api/**`), and Server Actions. No separate frontend server, worker process, WebSocket server, or Nginx exists in code.

Required on VPS for core MVP: **Next.js app + PostgreSQL 16**. **Redis 7 is required only for scheduled publishing** (distributed lock in `src/lib/publishing/queue.ts`); app boots and most features work without it, publishing does not. Cron is **not a VPS process** — it is HTTP `GET/POST /api/cron/*` triggered externally (Cloudflare Worker in `worker-cron/cron.js` every 10 min, or system cron + `curl`).

External-by-design: Cloudinary (images), Meta/X/TikTok APIs, Paymob, NaraRouter AI, Firebase/FCM. Local disk (`public/uploads`) stores documents/PDF/DOCX. No SMTP/Resend/Nodemailer sending code exists in `src/` — email is link-copy/manual only.

**Verdict: YES, WITH LIMITATIONS** on Core 2 Duo E6300 + 4GB RAM for 1 paying user, **only if**: build off-server, run natively (no Docker), keep DB on-VPS, keep media/AI/payments/push external, use Cloudflare Tunnel + HTTPS, add uploads volume + Postgres backups. Build-on-server and Docker-Compose-all-services are **Risky / Not recommended**. Biggest bottleneck is **RAM during `next build` + slow 2-core CPU (bcrypt cost 12, SSR, TLS) + old disk I/O**, not idle runtime.

## 2. Actual Current Architecture

1. **Monolith, separate frontend/backend, or hybrid?** Monolith. `src/app/` contains pages + `src/app/api/` (24 route files) + `'use server'` actions in `src/lib/actions/`. One deployment unit.
2. **Framework/runtime?** Next.js 16.2.12 standalone, React 19.2.4, Node 20 (`Dockerfile:3,8,38`, `package.json:72,74`). No Bun/Deno/edge-only code; `wrangler.jsonc` is for Cloudflare hosting variant (`main: .open-next/worker.js`), not the VPS path.
3. **Services required for MVP?** `app` + `postgres`. Verified: `src/app/api/health/route.ts:8` fails without DB; all core reads go via `src/lib/prisma.ts`.
4. **Optional services?** Redis (publishing lock only), Cloudinary (images only), Firebase/FCM (push only), Paymob (paid plans only), NaraRouter (AI only), Meta/X/TikTok (publishing destinations only).
5. **External managed services?** Cloudinary API, Paymob API (`accept.paymob.com`), Meta Graph `v22.0`, X/TikTok APIs, FCM `https://fcm.googleapis.com/fcm/send`, NaraRouter URL. None must run on VPS.
6. **Must run on VPS?** Only `node server.js` + PostgreSQL. Redis can run on VPS (30 MB image, tiny data) or be dropped if publishing disabled.
7. **Is PostgreSQL required?** Yes. `prisma/schema.prisma:10-12` (`postgresql`, `DATABASE_URL` + `DIRECT_URL`), 13 migrations in `prisma/migrations/`, ~40 models. No SQLite fallback.
8. **Is Redis required/optional?** Optional for boot, required for publishing. `src/lib/redis.ts:7` eagerly creates `ioredis` client; `src/lib/publishing/queue.ts:134-146` uses `SET NX PX` lock + `DEL`. No Bull/BullMQ — grep for `bullmq|Bull` finds nothing. In-memory `src/lib/rate-limit.ts` does not use Redis.
9. **Are workers required?** No separate worker process/file. “Worker” = `processPublishingQueue()` called inside API routes. `worker-cron/cron.js` is a Cloudflare scheduled fetch shim, not a VPS daemon.
10. **Are cron jobs required?** Required only for: auto-publish (`/api/cron/run`, `/api/cron/publish`), subscription expiry (`/api/cron/check-expired`), reminders (`/api/cron/post-reminder`). Can be a single host `cron + curl` or Cloudflare cron. No `node-cron`/systemd unit in repo.
11. **Separate frontend server after build?** No. `next.config.ts:4` `output:"standalone"` produces `server.js`; `Dockerfile:47-48` copies `.next/standalone + .next/static + public`.
12. **Reverse proxy required?** No for function. Required in practice for HTTPS (cookies `secure:true` in prod, Paymob/Meta webhooks, OAuth redirects). Not included in repo — no `nginx.conf`.
13. **Is Docker necessary?** No. `Dockerfile` + root `docker-compose.yml` are convenience wrappers.
14. **Can MVP run without Docker?** Yes: Node 20 + Postgres 16 + (optional Redis 7) installed via apt, `npm ci && npx prisma generate && npm run build && npx prisma migrate deploy && node .next/standalone/server.js` or `npm start`.
15. **Hidden runtime deps?** `openssl` in runner (`Dockerfile:44` — Prisma engines on alpine), writable `public/uploads` (`src/lib/upload.ts:8,39`), `ENCRYPTION_KEY` (AES-256-GCM for OAuth tokens, `src/lib/crypto.ts:6-14`), `JWT_SECRET`, `DATABASE_URL/DIRECT_URL`. No sharp/ffmpeg/poppler/ImageMagick in `package.json`; no native modules beyond Prisma engines.

**Classification:**

- Required for current MVP: Next.js standalone, Node 20, PostgreSQL 16, `prisma migrate deploy`, persistent `pgdata`, persistent `public/uploads`.
- Required only for specific features: Redis (scheduled publishing), Cloudinary vars (image upload), `ENCRYPTION_KEY` + Meta/X/TikTok vars (social publish), Paymob vars (checkout/webhook), `FIREBASE_SERVER_KEY` (push), NaraRouter URL (AI).
- Optional/can be disabled: all of the above feature flags, FCM, reminders, AI.
- Dev-only: `docker/docker-compose.override.yml` (bind-mount + `npm run dev`), `prisma-studio` profile, `vitest`, `eslint`, `tsx`, `seed.ts`.
- Planned but not implemented: SMTP/Resend email delivery (only docs + `privacy/page.tsx:170` mention; `docs/NOTIFICATION_SYSTEM_AUDIT.md:42` confirms “none”), separate queue/worker infra, K8s/Proxmox.

## 3. Current MVP Features

Verified from routes + actions + schema (not roadmap docs):

- Auth: email/password + bcrypt cost 12, DB sessions (`Session`), JWT helper, password-reset + email-verify tokens (token created, but **no email sent** — returns success message, link must be shared manually). `src/lib/auth.ts`, `src/lib/actions/auth.ts`.
- Workspaces/members/invites: link-token invites, no SMTP (`docs/MARKETOS-PRD-CURRENT.md:220` confirms `sentByEmail:false`).
- Content/strategy/planning/calendar/tasks/campaigns/SWOT/media: full CRUD via Server Actions, Postgres-backed.
- Portfolio builder: `UserProfile/ProfilePage/PageSection/ProjectPage/ProjectItem/Testimonial/Service`, public `/u/[username]` + subdomain rewrite in `src/middleware.ts:27-41`, view tracking `PortfolioViewEvent`.
- Publishing: schedule → `processPublishingQueue()` → Facebook/Instagram/X/TikTok + `PublishLog`, retry max 3 + exponential backoff, Redis lock, FCM notify. `src/lib/publishing/queue.ts:11-15,176-179`.
- Uploads: images → Cloudinary unsigned preset (`src/app/api/upload/route.ts:66-90`); documents (PDF/DOCX/XLSX ≤20 MB) → local `public/uploads/<userId>-<uuid>.<ext>` + `MediaFile.path` (`src/lib/upload.ts:33-51`). No local image fallback if Cloudinary unset.
- Billing: Paymob intent + HMAC webhook → `Subscription/Payment` (`src/lib/payments/paymob.ts`, `src/app/api/payments/*/route.ts`). Plans `starter:30000 / pro:60000` cents.
- AI: NaraRouter HTTP only, returns `null` provider if `NEXT_PUBLIC_NARA_ROUTER_URL` empty (`src/lib/ai/nara.ts:5-6`) — safe to disable.
- Push: FCM legacy endpoint, no-op + warn if `FIREBASE_SERVER_KEY` missing or no tokens (`src/lib/fcm.ts:23-29`). Client Firebase config hardcoded in `src/lib/firebase.ts:3-10`.
- Admin/analytics/audit/referrals/shared-links: implemented, DB-only, no extra infra.

## 4. Required Runtime Services

| Service | Required? | Evidence |
|---|---|---|
| Next.js standalone `node server.js` :3000 | Yes | `Dockerfile:52`, `next.config.ts:4` |
| PostgreSQL 16 | Yes | `schema.prisma:10`, `health/route.ts:8` |
| Redis 7 | Feature-only (publishing) | `queue.ts:135,146`; boot does not check Redis |
| Cron trigger (curl / Cloudflare) | Feature-only | `api/cron/*/route.ts`, `worker-cron/cron.js:7-9`, `wrangler.cron.jsonc:7-9` |
| Nginx/Caddy | No (recommended for TLS) | No config in repo |
| Docker Engine | No | Native run possible |
| SMTP/Resend | Not implemented | No sending code in `src/` |
| Cloudinary/Paymob/FCM/AI/Meta/X/TikTok | External, feature-only | See §8 |

## 5. Production Startup and Build Commands

Found in files (exact):

- Install: `npm ci` — `Dockerfile:6`
- Prisma client: `npx prisma generate` — `Dockerfile:35`
- Build: `npm run build` (= `next build`) — `package.json:7`, `Dockerfile:36`
- Start (prod): `sh -c "npx prisma migrate deploy && node server.js"` — `Dockerfile:52`
- Port: `3000`, `HOSTNAME=0.0.0.0`, `NODE_ENV=production` — `Dockerfile:40-42`, `docker-compose.yml:52-53`
- Health: `curl -f http://localhost:3000/api/health` — `package.json:32`; compose healthcheck uses `pg_isready` + `redis-cli ping`
- Alt scripts: `db:migrate:deploy: prisma migrate deploy` (`package.json:15`), `db:seed: tsx prisma/seed.ts` (`package.json:17`)
- Stale variant: `docker/docker-compose.yml:68` runs `npm install && prisma generate && migrate deploy && db seed` in a `migrate` profile; root compose does migrate inside `app` startup instead. Do not mix the two compose files.

Runtime needs at startup:

- Node.js 20: yes.
- Standalone build: yes (`server.js` only exists after `next build`).
- `migrate deploy`: yes (13 migrations; app does it on every boot in Docker path).
- `prisma generate`: build-time yes, runtime no (already generated).
- Redis at startup: no (lazy failure only on publish path; ioredis retries in background).
- Postgres at startup: yes for any request (compose `depends_on: service_healthy`).
- Worker/scheduler process: no.
- Persistent local storage: yes — `public/uploads` + `pgdata`. Root `docker-compose.yml:78-80` persists only `pgdata/redisdata`, **not** `./uploads` (comment in `upload.ts:5-7` warns to mount it — currently unmounted = data loss on recreate).
- Writable FS: yes (`fs.mkdir(..., recursive:true) + writeFile`).
- WebSockets/long-lived: no (plain `fetch` to external APIs, no `ws` dep).
- Special OS pkgs: `openssl` on alpine (`Dockerfile:44`); native needs `nodejs-20 + postgresql-16 + redis-server + ca-certificates`.

## 6. Service Resource Analysis

No measured profiling in repo. Below are **estimates** based on known footprints (Node 20 + Next 16 standalone + PG16-alpine + Redis7-alpine, ~900 MB `node_modules`, 1.6 GB `.next` measured locally) — not metered values.

| Service / Process | Required for MVP? | Runs on VPS? | External or Local? | Estimated RAM | Estimated CPU impact | Notes |
|---|---|---|---|---|---|---|
| Base OS (Debian minimal + sshd + cron) | Yes | Yes | Local | 350–600 MB | Negligible | Exact depends on desktop vs server install; use server, no GUI |
| Node.js + Next standalone (`node server.js`) idle, 1 user | Yes | Yes | Local | 300–600 MB idle, 700 MB–1 GB under SSR + upload | Medium; 1–2 cores spikes on cold start/SSR/bcrypt | `bcrypt cost 12` (`auth.ts:11`) is deliberately slow; E6300 lacks AES-NI → TLS+AES-GCM slower |
| PostgreSQL 16-alpine, 1 DB, low traffic | Yes | Yes (recommended) | Local (or external e.g. Supabase/Neon to offload) | 200–350 MB tuned (`shared_buffers=128MB`, `max_connections=20`) | Low idle, medium on migrations/analytics | `DATABASE_URL ...connection_limit=20` in root compose:50 |
| Redis 7-alpine (lock only) | Publishing only | Yes if publishing on | Local (or Upstash/external) | 30–80 MB | Negligible | No persistence needed (locks TTL 600s, `queue.ts:12`); compose volume path is wrong — see §10 |
| Cron trigger (`curl` via host cron) | Publishing only | Yes (tiny) | Local timer, calls localhost | <5 MB transient | Negligible | Or keep Cloudflare `marketos-cron` every 10 min — zero VPS cost |
| Caddy/Cloudflare Tunnel (TLS) | Recommended | Yes | Local agent + Cloudflare edge | 20–50 MB | Low | Needed for `secure` cookies + webhooks; Tunnel avoids port-forward |
| Docker Engine + 3 containers overhead | No | Only if Option A | Local | 200–400 MB extra + image disk ~1–2 GB | Low steady, high during build | Avoid on 4 GB; native saves this |
| `next build` (one-shot) | Build-time only | **Do NOT run on VPS** | Build elsewhere | 2–3 GB peak (Next 16 + TipTap + FullCalendar + Prisma) | 100% both cores 5–15 min on E6300 | Measured `node_modules 897 MB`; OOM risk without 4 GB swap |

## 7. 4GB RAM / Core 2 Duo Compatibility

E6300 (2006 Conroe, 2C/2T @1.86 GHz, x86_64, no AES-NI, typically DDR2 + HDD) — honest assessment:

### A. Running the production MVP (built elsewhere, native, PG + app, Redis optional)

**Possible with limitations.** Steady ~1.0–1.7 GB used (OS 0.5 + app 0.4–0.6 + PG 0.25 + Redis 0.05 + Tunnel 0.03) leaves ~2 GB headroom. Single user browsing/dashboard/portfolio + occasional publish will work, but cold starts slow (5–15 s first SSR), login hashing noticeably slow, concurrent image uploads (5 MB limit) + AI/publish will spike CPU to 100%. HDD makes Postgres + Next I/O laggy. Add 2–4 GB swap as safety, set `NODE_OPTIONS=--max-old-space-size=768`, PG low-memory tuning, log rotation. Suitable as weeks-long bridge, not months.

### B. Building the project on the server (`npm ci + next build`)

**Not recommended.** `next build` on 2 slow cores with 4 GB will thrash/OOM (needs >2 GB + large `/tmp`), `npm ci` alone downloads ~900 MB deps. If forced: add 4–8 GB swap on fastest disk, `npm ci --no-audit --no-fund`, `next build` with nothing else running, expect 10–30 min + possible failure. Correct flow: build on your dev machine/CI, `rsync` `.next/standalone + .next/static + public + prisma/` to VPS.

### C. Running development mode (`next dev`)

**Not recommended.** `dev` keeps full compiler + HMR in RAM (1.5–2.5 GB alone), twice as slow on E6300, plus DB/Redis. Dev belongs on your workstation.

### D. Running all services simultaneously (Docker + app + PG + Redis + build/tools/Studio)

**Risky to Not recommended.** Docker overhead + three containers + build cache exhausts 4 GB; HDD + overlayfs worsens I/O; `docker-compose build` on-server likely OOM-kills. If Docker insisted: prebuild image elsewhere, `docker pull`, run only `app+db+redis` with memory limits, never build on-server.

## 8. External Services and Dependencies

Verified by reading call sites, not names:

| Component | Current implementation | Must run locally? | Can use external service? | Impact on VPS |
|---|---|---|---|---|
| Cloudinary | Unsigned upload `POST https://api.cloudinary.com/.../image/upload` (`upload/route.ts:81`, `cloudinary.ts:22`); delete needs `CLOUDINARY_API_KEY/SECRET`. Graceful error if unset. | No | Already external; keep it | Offloads image bytes/CPU; without it image upload 500s but app runs |
| Local documents | `saveFileLocally()` → `public/uploads/<userId>-<uuid>.<ext>` + `MediaFile.path` (`upload.ts:33-51`) | Yes | Could move to R2/S3 later (code change) | Needs persistent volume + backup; 20 MB/file limit |
| Resend/SMTP | **Not implemented.** No `Resend`/`nodemailer` import in `src/`; privacy page lists Resend only as disclosure. Invites/reset links are DB tokens + manual copy. | N/A | Add later if needed | Zero VPS impact today |
| NaraRouter AI | `POST ${NARA_ROUTER_URL}/api/generate`, `null` if env empty (`ai/nara.ts:5-6`) | No | Already external; leave unset to disable | Zero cost when disabled |
| Cloudflare | Tunnel/edge optional; `wrangler.jsonc` (open-next worker + KV `PUBLISH_QUEUE_LOCK`) + `worker-cron/cron.js` (fetch `/api/cron/run` every 10 min) are Cloudflare-hosted alternatives | No | Keep cron on Cloudflare to save VPS cron | Saves VPS CPU; KV lock variant only applies to Cloudflare deploy, VPS uses Redis lock |
| Paymob | `accept.paymob.com` auth/order/payment-key + HMAC webhook (`paymob.ts:44,84,94`, `webhook/route.ts:9-12`) | No | Already external | Needs public HTTPS URL for webhook; no local cost |
| Firebase/FCM | Client SDK hardcoded (`firebase.ts:3-10`); server `POST fcm.googleapis.com/fcm/send` with `FIREBASE_SERVER_KEY`, silent skip if missing (`fcm.ts:25-29`) | No | Already external | Zero cost when key unset |
| Meta/X/TikTok | OAuth + publish via Graph/X/TikTok APIs; tokens AES-256-GCM encrypted with `ENCRYPTION_KEY` (`crypto.ts`, `queue.ts:322`) | No | Already external | `ENCRYPTION_KEY` must be stable — rotation breaks decrypt of stored tokens |
| PostgreSQL | Required local (or managed) | Yes unless migrated | Yes — Supabase/Neon/RDS offloads ~300 MB + I/O + backups | Biggest VPS saving if moved; adds latency + cost |
| Redis | Lock only, TTL 10 min | No | Yes — Upstash/external or drop if publishing disabled | Saves ~50 MB; trivial vs PG/app |

## 9. Features That Can Be Disabled

- **Scheduled auto-publishing** (`/api/cron/run|publish` + `processPublishingQueue`). Implemented: yes. Safe to disable? Yes — set no cron trigger; content stays `scheduled`, manual publish path unaffected. Lost: auto-post to socials. Config-only (remove cron job / unset `CRON_API_KEY`).
- **Subscription expiry sweeper** (`/api/cron/check-expired`). Implemented: yes. Safe to disable short-term? Yes for 1 user — run manually (`curl` once/day). Lost: auto downgrade to free. Config-only.
- **Post reminders** (`/api/cron/post-reminder`, needs `CRON_SECRET` header `x-cron-secret`). Implemented: yes. Safe: yes. Lost: 30-min FCM reminders. Config-only. Note inconsistency: this route uses `CRON_SECRET` while others use `CRON_API_KEY` — set both to same value or fix code.
- **AI generation** (NaraRouter). Implemented: yes, optional. Safe: yes — leave `NEXT_PUBLIC_NARA_ROUTER_URL` empty → provider `null`. Lost: AI suggestions. Env-only.
- **Push notifications** (FCM). Implemented: yes, degrades gracefully. Safe: yes — unset `FIREBASE_SERVER_KEY`. Lost: publish/reminder pushes. Env-only.
- **Image uploads** (Cloudinary). Implemented: yes. Safe to leave unconfigured? Yes — route returns 500 with clear message, documents still work. Lost: image uploads. Env-only. Do not “disable” documents to save space — they are core to portfolios.
- **Paymob checkout** — Implemented: yes. Safe: yes if first user is manual/trial — unset Paymob vars, keep free/trial plan. Lost: card checkout. Env + DB plan config.
- **Social OAuth (Meta/X/TikTok)** — Implemented: yes. Safe: yes if publishing paused — unset `META_APP_ID/SECRET`, `X_CLIENT_*`, `TIKTOK_*`. Lost: connected accounts. Env-only.
- **Analytics/view tracking** (`PortfolioViewEvent`) — Implemented: yes. Disabling saves trivial DB writes; not worth code change for 1 user. Keep.
- Do NOT disable: Postgres, migrations, auth sessions, `ENCRYPTION_KEY` (if any connected account exists), `public/uploads` persistence.

## 10. Production Risks

Actual issues found (not hypothetical):

- **Uploads data loss:** root `docker-compose.yml` has no `./uploads:/app/public/uploads` mount despite `upload.ts:5-7` warning. Container recreate wipes documents. Must add volume + backup even on native (backup `public/uploads` + `pg_dump`).
- **Redis volume misconfigured:** `redis: volumes: - redisdata:/var/lib/redis/data` but official `redis:7-alpine` uses `/data`. Persistence ineffective. Harmless today (only ephemeral locks) but fix to `/data` or drop persistence.
- **Cron auth inconsistency:** `post-reminder` checks `x-cron-secret == CRON_SECRET`, others check `Authorization: Bearer CRON_API_KEY`, and both allow open access if var unset (`if (apiKey && ...)`). Must set both secrets + firewall `/api/cron/*` to localhost/Cloudflare.
- **Secrets:** `JWT_SECRET` has dev fallback (`auth.ts:8`), `ENCRYPTION_KEY` throws if missing/wrong length (`crypto.ts:8-13`) — publishing breaks hard. `PAYMOB_*` falls back to `system_settings` table — audit those rows. `.dockerignore` correctly excludes `.env*`.
- **HTTPS/cookies:** `secure:true` cookies in prod (`actions/auth.ts:34,41`) + `middleware.ts:34` subdomain logic depending on `NEXT_PUBLIC_APP_URL` — HTTP-only VPS breaks login persistence and portfolio subdomains. Needs Caddy/Tunnel + correct `NEXT_PUBLIC_APP_URL=https://...`.
- **Webhooks need public URL:** Paymob HMAC (`webhook/route.ts`), Meta verify token (`webhooks/meta/route.ts:6`), TikTok secret (`webhooks/tiktok/route.ts:13`) all require public HTTPS + stable env values. Test with provider dashboards before launch.
- **No backups/health/restarts:** No `pg_dump` cron, no log rotation, no systemd `Restart=always` (only Docker `restart:always`). Add timer + `journald`/`logrotate` + `/api/health` check.
- **Stale `docker/` compose:** references `postgres:15`, `docker/Dockerfile` (missing — real `Dockerfile` is at root), no Redis, different env names. Ignore it; use root `Dockerfile` + `docker-compose.yml` or native.
- **Firebase client keys hardcoded** (`firebase.ts:5`) — fine for public web keys, but rotate via env later; `FIREBASE_SERVER_KEY` legacy endpoint is deprecated by Google — plan migration to FCM v1 if push matters.
- Needs verification (not code issues): ISP port 80/443 open vs Tunnel, DNS `A`/`CNAME`, `NEXT_PUBLIC_APP_URL` vs actual domain, Paymob iframe/order IDs in prod, Meta app review state, TikTok/X quotas.

## 11. Recommended Deployment Architecture

### Option A — Docker Compose (root `docker-compose.yml`: `app + db + redis`)

- Services: 3 containers + Docker Engine, `pgdata` volume (+ must add `uploads` mount + fix Redis path).
- Resource: +200–400 MB engine overhead, 1–2 GB image disk, slower on HDD/overlayfs.
- Complexity: low for dev parity (`docker:up/down/logs`), but harder to debug OOM on 4 GB, rebuilds heavy.
- Reliability: `restart:always` + healthchecks good; uploads-loss bug must be patched.
- Backup: `docker exec ... pg_dump` + volume copy; easy to `docker save/load` to stronger VPS.
- Verdict for this hardware: **heavier, not appropriate** as first choice.

### Option B — Native Linux installation (recommended)

- Services: `postgresql-16 + redis-server (optional) + node-20 app via systemd + (Caddy or cloudflared)`.
- Resource: saves Docker overhead (~300 MB), less disk, faster I/O on bare ext4.
- Complexity: `apt install`, `.env` file, `systemd` units (2 files), host `cron` for `/api/cron/*`, `pg_dump` timer. Slightly more setup, far easier to keep alive on 4 GB.
- Reliability: `systemd Restart=always`, `Requires=postgresql.service`, health `curl localhost:3000/api/health`.
- Backup/migration: `pg_dump + tar public/uploads` → restore on new VPS by same steps; portable because app is standalone.
- Verdict: **appropriate** — minimal RAM, maximal control, easiest to reason about on old PC.

**Recommendation: Option B native.** Build on your workstation (`npm ci && npx prisma generate && npm run build`), copy `/.next/standalone + .next/static + public + prisma + package.json` to `/opt/marketos`, run `npx prisma migrate deploy`, start `node server.js` via systemd on :3000 behind Cloudflare Tunnel. Keep Redis local only if publishing needed; otherwise stop it. Keep Cloudinary/Paymob/FCM/AI external. This is the only setup that comfortably fits 4 GB + E6300 for one user.

## 12. Go / No-Go Decision

**YES, WITH LIMITATIONS**

1. **Must run on server:** Debian server (no GUI) + Node 20 `server.js` (:3000) + PostgreSQL 16 + host cron (`curl /api/cron/run` every 10 min if publishing on) + Tunnel/Caddy for HTTPS + persistent `/opt/marketos/public/uploads` + `pgdata`.
2. **Should stay external:** Cloudinary images, Paymob, Meta/X/TikTok APIs, FCM, NaraRouter AI, Cloudflare edge/cron. Optionally move Postgres to managed later to free ~300 MB.
3. **Must be disabled (initially):** `next dev`, on-server `next build`, Prisma Studio, seed/migrate-dev, AI if no router URL, FCM if no server key, Paymob if manual billing, social connects if publishing paused. Nothing core (auth/workspaces/content/portfolio/uploads) is disabled.
4. **Biggest bottleneck:** RAM spike during build (avoid) + E6300 single-thread speed (bcrypt-12 logins, SSR cold starts, TLS without AES-NI) + old HDD I/O. Idle fits; burst is slow.
5. **Minimum recommended for comfort:** 2 modern vCPU + 4 GB RAM + 40 GB SSD (e.g. $6 VPS) — same RAM but 3–5× CPU/I/O. Ideal: 2 vCPU + 8 GB + SSD when traffic grows.
6. **Force migration when:** >5 concurrent editors, daily publishing volume grows, build needed on-server, disk >70% (uploads/DB), p95 page >3 s, any OOM/swap thrash, need HA/backups/staging, or Paymob/Meta require SLA uptime the old PC cannot give.

## 13. Exact Files Inspected

`package.json`, `package-lock.json` (presence), `Dockerfile`, `docker-compose.yml` (root), `docker/docker-compose.yml`, `docker/docker-compose.override.yml`, `.dockerignore`, `.env.example`, `.env.docker`, `next.config.ts`, `prisma/schema.prisma`, `prisma/migrations/` (13 dirs + lock), `src/middleware.ts`, `src/lib/prisma.ts`, `src/lib/redis.ts`, `src/lib/auth.ts`, `src/lib/crypto.ts`, `src/lib/upload.ts`, `src/lib/cloudinary.ts`, `src/lib/fcm.ts`, `src/lib/firebase.ts`, `src/lib/rate-limit.ts`, `src/lib/ai/nara.ts`, `src/lib/payments/paymob.ts`, `src/lib/actions/auth.ts`, `src/lib/publishing/queue.ts`, `src/app/api/health/route.ts`, `src/app/api/upload/route.ts`, `src/app/api/me/route.ts`, `src/app/api/fcm/route.ts`, `src/app/api/cron/run|publish|check-expired|post-reminder/route.ts`, `src/app/api/payments/create|webhook/route.ts`, `src/app/api/auth/meta|x|tiktok/route.ts` + callbacks, `src/app/api/webhooks/meta|tiktok|x/route.ts`, `worker-cron/cron.js`, `wrangler.jsonc`, `wrangler.cron.jsonc`, plus `grep` for `process.env.*`, `redis|bullmq|ioredis`, `resend|smtp|nodemailer`, `websocket|socket.io`, `firebase|fcm`, and `docs/MARKETOS-PRD-CURRENT.md`, `docs/email-system-audit.md`, `docs/NOTIFICATION_SYSTEM_AUDIT.md` (to confirm email status).

## 14. Unknowns / Measurements Still Needed

- Real idle/under-load RSS of `node server.js` for this exact Next 16 build — meter on VPS with `systemd-cgtop` / `ps -o rss` + `curl /api/health` latency before promising SLA.
- `next build` peak RAM/time on E6300 — deliberately not tested (would disrupt host); assume OOM, verify only if forced.
- Disk type/health (`hdparm -tT`, `smartctl -a`, `df -h`, IOPS) — HDD vs SSD changes verdict margin significantly.
- Network: public IP vs CGNAT, ISP upload, port 80/443 reachability — determines Tunnel vs port-forward.
- Prod env values (`JWT_SECRET` length, `ENCRYPTION_KEY` 32-byte base64 stability, `CRON_API_KEY` vs `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`, Paymob/Meta/TikTok IDs) — not read for secrecy; must be verified at deploy.
- Expected first-user workload (portfolio size, uploads/day, scheduled posts/day) — current verdict assumes “very low”; higher volume invalidates it.
