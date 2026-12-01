# Media uploads: size limits and durability (prod)

Last verified: 2026-12-01 (commit b93a987).

## The full upload chain (every hop must allow the size)

A media upload passes through four layers. If any one of them is smaller than
the file, the upload fails or is silently truncated:

| Layer | Setting | Limit | Where |
| --- | --- | --- | --- |
| nginx-proxy-manager | `client_max_body_size` | **25m** | `/data/nginx/custom/server_proxy.conf` **on the VPS** (npm custom config, not in this repo) |
| Next.js middleware/proxy | `middlewareClientMaxBodySize` | `"20mb"` | `next.config.ts` |
| MCP/SSE transport | `maxRequestBodySize` | 20MB | `src/app/mcp/route.ts` |
| Media tool | decoded image cap | 10MB | `src/lib/mcp` media tool |

Tool-decoded images are limited to 10MB even though the transport allows 20MB.

## The nginx change (manual, lives on the server only)

`client_max_body_size 25m` was added to
`/data/nginx/custom/server_proxy.conf` inside the **nginx-proxy-manager**
container volume on the VPS (16.171.46.41). Without it, npm's default (~1m)
truncates large uploads before they reach the app and the user sees a
confusing failure.

**This file is not in this repo.** On a server rebuild or npm volume reset it
must be re-applied: edit `/data/nginx/custom/server_proxy.conf` on the VPS,
add `client_max_body_size 25m;` inside the `server` block for
marktos.online, then `docker exec nginx-proxy-manager nginx -s reload`
(or restart the container).

## Upload durability

Uploads are stored on the host volume `/opt/apps/marketos/uploads`, mounted
into the app container at `/data/uploads`. Files survive container recreation.
Backups (Postgres dump + uploads archive, 7-day retention, written with
`umask 077`) run daily at 03:30 UTC (05:30 Cairo) via cron on the VPS.
