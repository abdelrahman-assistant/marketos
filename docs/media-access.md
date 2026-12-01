# Media access model (MarketOS uploads)

How an uploaded file is stored, who can read it, and what publishing needs.

## Storage

- Files live on the uploads volume (`UPLOAD_DIR`, `/data/uploads` in the app container,
  bind-mounted from `/opt/apps/marketos/uploads` on the host). A container recreation
  keeps them; a container-local write does not, which is how the Nov 29 uploads were
  lost before the mount existed.
- The database row (`media_files`) holds the owner, stored name, mime type, size and the
  public path `/uploads/<storedName>`. The path is stable; the file is the source of truth.
- `POST /api/upload` (web) and the MCP `upload_media` tool both write here. Images are
  converted to WebP at 2048px; GIFs keep their animation.

## Who can read `/uploads/<storedName>`

`src/app/uploads/[name]/route.ts` allows exactly two cases:

1. **Signed URL** - `?e=<expiry>&s=<hmac>`, produced by `signUploadUrl()`
   (`src/lib/upload-sign.ts`, default 6 hours). Used for public share pages.
2. **A logged-in user** who is the uploader, or who shares a workspace with the uploader.
   Platform admins are explicitly denied.

Anonymous requests are denied, and a request from a different account gets 403. A signed
URL keeps working until it expires, so treat one as a bearer token for that file.

## Publishing

- Adapters that read the bytes themselves (Bluesky: `src/lib/publishing/worker.ts` reads
  `UPLOAD_DIR`) need no URL and no public access. This is the only implemented adapter today.
- Adapters where the **provider fetches the image** (Meta Instagram `image_url`, any Postiz
  media field that expects a link) must be handed a signed URL, not the bare `/uploads/...`
  path: call `signUploadUrl(path, ttl)` with a TTL that covers the publish time plus retries.
  The Postiz and Meta adapters are stubs (`implemented: false`) today, so no provider
  currently fetches media over HTTP.
- Never widen the route to anonymous reads to make a provider work. Sign instead, and keep
  the TTL as short as the schedule allows.

## MCP

A token acts as its user: `upload_media` stores the file under that user's account, so the
user and their workspace members can see it and nobody else can. Scheduling a content item
copies its `media_urls` into the publish job, so what the post shows is what gets queued.
