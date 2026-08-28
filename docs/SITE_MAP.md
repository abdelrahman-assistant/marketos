# MarketOS — Site Map

## Public / Marketing
- `/` — Landing page (home)
- `/contact` — Contact page
- `/privacy` — Privacy policy
- `/terms` — Terms of service
- `/data-deletion` — Data deletion request
- `/owner` — Owner / operational page

## Authentication
- `/login` — Login
- `/register` — Register
- `/reset-password` — Reset password
- `/update-password` — Update password
- `/verify-email` — Email verification
- `/auth/callback` — OAuth callback handler
- `/accept-invite` — Accept workspace invitation

## Workspaces
- `/workspace` — Workspace list / selector
- `/workspace/create` — Create new workspace
- `/workspace/[id]` — Workspace home
  - `/workspace/[id]/dashboard` — Dashboard
  - `/workspace/[id]/content` — Content list
    - `/workspace/[id]/content/new` — New content
    - `/workspace/[id]/content/[contentId]` — Content detail
  - `/workspace/[id]/media` — Media library
  - `/workspace/[id]/strategy` — Strategy list
    - `/workspace/[id]/strategy/templates` — Strategy templates
    - `/workspace/[id]/strategy/[strategyId]` — Strategy detail
  - `/workspace/[id]/planning` — Planning list
    - `/workspace/[id]/planning/[planDocId]` — Planning detail
  - `/workspace/[id]/calendar` — Calendar
  - `/workspace/[id]/swot` — SWOT
  - `/workspace/[id]/tasks` — Tasks
  - `/workspace/[id]/members` — Members
  - `/workspace/[id]/analytics` — Analytics
  - `/workspace/[id]/[module]` — Dynamic module route
  - `/workspace/[id]/settings` — Workspace settings
    - `/workspace/[id]/settings/billing` — Billing

## Dashboard (app-level)
- `/analytics` — Analytics
- `/calendar` — Calendar
- `/content` — Content list
  - `/content/new` — New content
  - `/content/[id]` — Content detail
- `/media` — Media library
- `/planning` — Planning list
  - `/planning/[id]` — Planning detail
- `/plans` — Plans
- `/publishing` — Publishing
- `/settings` — Settings
  - `/settings/accounts` — Connected accounts
- `/strategy` — Strategy list
  - `/strategy/quick-start` — Quick start
  - `/strategy/templates` — Templates
  - `/strategy/wizard` — Strategy wizard
  - `/strategy/[id]` — Strategy detail
- `/swot` — SWOT

## Admin
- `/admin` — Admin dashboard
  - `/admin/analytics` — Admin analytics
  - `/admin/audit` — Audit log
  - `/admin/revenue` — Revenue
  - `/admin/settings` — Admin settings
  - `/admin/workspaces` — Workspaces management
  - `/admin/api` — Admin API explorer
    - `/admin/api/[userId]` — Per-user API
    - `/admin/api/[userId]/workspaces` — Per-user workspaces API
  - `/admin/api/export` — Data export

## Shared / Public Links
- `/share/[slug]` — Shared generic
- `/share/swot/[slug]` — Shared SWOT
- `/share/content/[publicId]` — Shared content
- `/share/strategy/[slug]` — Shared strategy
- `/share/planning/[slug]` — Shared planning
- `/share/calendar/[slug]` — Shared calendar

## API Routes
### Auth
- `/api/auth/meta` + `/api/auth/meta/callback` — Meta OAuth
- `/api/auth/tiktok` + `/api/auth/tiktok/callback` — TikTok OAuth
- `/api/auth/x` + `/api/auth/x/callback` — X OAuth

### Cron
- `/api/cron/run` — Cron runner
- `/api/cron/publish` — Scheduled publishing
- `/api/cron/post-reminder` — Post reminders
- `/api/cron/check-expired` — Expired subscription check

### Payments & Webhooks
- `/api/payments/create` — Create payment
- `/api/payments/webhook` — Payment webhook
- `/api/webhooks/meta` — Meta webhook
- `/api/webhooks/tiktok` — TikTok webhook
- `/api/webhooks/x` — X webhook

### Misc
- `/api/health` — Health check
- `/api/me` — Current user
- `/api/fcm` — Firebase Cloud Messaging token
- `/api/public-content` — Public content lookup
