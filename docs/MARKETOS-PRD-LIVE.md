# MarketOS — Live Product PRD

> Covers only what is usable in the product today. Excluded features are listed in §6.

## 1. Product Overview

MarketOS is a multi-tenant marketing operations platform for freelancers, social media managers, and small agencies. Each customer account holds multiple workspaces — typically one per client or brand — and each workspace runs the full marketing loop: brand strategy, SWOT analysis, monthly planning, content creation with review and approval, calendar scheduling, and automatic publishing to Facebook, Instagram, TikTok, and X, with publishing analytics and no-login share links for client review. A built-in portfolio builder turns finished work into a public bilingual (English/Arabic) portfolio page. The product bills in Egyptian pounds and works in English and Arabic with full right-to-left support.

## 2. User Roles

| Role | What they can do today |
|---|---|
| **Admin** | Create and manage workspaces, change workspace settings, manage billing, invite managers and employees, assign managers, review and publish content, manage calendar and tasks |
| **Manager** | Run daily operations, create and review content, manage calendar and tasks, invite employees, view analytics |
| **Employee** | Work on assigned tasks and content, upload media, view their workspace modules |

Task assignment defines responsibility only — every member sees their full workspace module scope. Access to Members requires manager level or above; workspace settings and billing require admin.

## 3. Core Modules

### Workspaces
One workspace per client or brand, holding that client's strategy, plans, content, calendar, tasks, files, social connections, team, and analytics. Users browse all workspaces in a directory, create new ones within their plan limit, and open each in its own sidebar shell. Workspaces can be active, paused, or archived.
- What works today:
  - Workspace directory with create, open, and status management
  - Per-workspace sidebar (Work, Strategy, Calendar, Team, Settings)
  - Full data isolation between workspaces, including publishing guards

### Dashboard
A daily operational overview for the open workspace.
- What works today:
  - Metric cards including active campaigns, content by status, and upcoming items
  - Progress, upcoming-scheduled, and recent-activity panels
- Known Gaps:
  - No trend charts, social reach data, or AI commentary — operational counts only

### Strategy
A brand strategy studio capturing positioning before any content is made.
- What works today:
  - Blank, quick-start, and step-by-step wizard creation covering brand, audience, goals, pillars, and voice
  - Brand sidebar (name, industry, audience, persona, pains, goals, campaign, logo)
  - System template gallery across 13 categories, plus favorites
  - Version history, comments, and revocable no-login public share links
  - Built-in AI drafting panel using the workspace's brand context
- Known Gaps:
  - Links from strategy pillars and campaigns into content are by naming convention, not enforced

### SWOT
A structured analysis board feeding strategy work.
- What works today:
  - Four-quadrant board with priorities, tags, notes, drag ordering, and card moving
  - Insights panel, export, one-click strategy generation from the board
  - No-login public share links

### Planning
Spreadsheet-style monthly content plans that drive the calendar.
- What works today:
  - Plan grid with week, date, platform, content type, topic, goal, pillar, campaign, call-to-action, status, and notes
  - Plan templates, share modal, and a public read-only view (month, week, agenda, day)
- Known Gaps:
  - Turning a plan row into a content item does not carry the campaign link automatically

### Content & Review Workflow
Post creation with a gated review lane from draft to scheduled.
- What works today:
  - Creation with live per-platform previews (Instagram, Facebook, LinkedIn, TikTok, X, Threads)
  - Guarded statuses: draft, in review, changes requested, approved, ready, scheduled, published
  - Reviewer assignment, approve/request-changes with notes, version history, comments, share links
  - Separate planned-date (intent) and scheduled-date (publish trigger) with past-date protection
- Known Gaps:
  - Each item publishes to one platform; there are no per-platform caption, media, or privacy overrides

### Marketing Calendar
A unified month, week, and day view of everything dated in the workspace.
- What works today:
  - Content, tasks, planning items, custom and meeting events, holidays, and campaigns in one view
  - Drag-and-drop rescheduling, resizing, type filters, search, quick-create, and a post detail drawer
- Known Gaps:
  - None confirmed

### Tasks
Team task tracking in list and board form.
- What works today:
  - List and kanban-board views with drag-between-statuses, search, and assignment
- Known Gaps:
  - None confirmed

### Files & Media
A per-workspace media library plus document uploads.
- What works today:
  - Image and video library with folder-style organization for attaching to content
  - Document uploads with shareable links
  - Plan storage limits enforced on upload
- Known Gaps:
  - None confirmed

### Publishing Queue
Scheduled posts publish themselves through connected social accounts, with a full attempt ledger.
- What works today:
  - Account connection for Facebook Pages, Instagram, TikTok, and X via platform login, with status and expiry labels and disconnect
  - Automatic publishing of due posts with token refresh, up to three attempts with backoff, and per-attempt success/failure logs
  - Publish history view, failure reasons, manual retry, and success/failure alerts
  - Cross-workspace and platform-mismatch publishes are blocked
- Known Gaps:
  - Connecting Meta links every Page at once — there is no per-Page picker, so agencies should connect one client's assets per workspace deliberately
  - Instagram requires a professional account linked to a Facebook Page; personal accounts cannot publish
  - TikTok posts stay private until the app passes TikTok's audit; X posting needs a funded production app under 2026 pay-per-use billing; multi-client Meta use needs App Review — availability per platform depends on these approvals, not just the product

### Analytics
Performance reporting over the workspace's own publishing activity.
- What works today:
  - Totals, success rate, average time-to-publish, per-platform breakdown, 14-day daily series, and recent failures
- Known Gaps:
  - No social reach or engagement imports and no portfolio view counts — MarketOS activity only
  - The workspace analytics page is reachable by URL but currently unlinked from the sidebar

### Team & Members
Per-workspace membership with role control.
- What works today:
  - Member list, role display, role changes, member removal, and token-based invite links opened via an accept-invite page
- Known Gaps:
  - Invitations are link-only — there is no invitation email; the inviter shares the link manually

### Settings
Account, workspace, and platform configuration.
- What works today:
  - Account profile and language preferences
  - Social accounts overview with connect, status, and disconnect
  - Workspace profile and status (admin only), workspace billing (admin only), and a platform admin console (users, revenue, audit log, settings)

### Portfolio Builder
A private split-pane editor for the user's public professional page.
- What works today:
  - Live editor-plus-preview with seven sections: Hero, About, Experience, Services, Skills, Projects, Footer
  - Section reordering, visibility toggles, and project ordering
  - Theming: colors, light/dark backgrounds and text, fonts, logo, color mode, action buttons
  - Side-by-side English/Arabic inputs for every section
  - Project case-study pages with covers, tags, galleries, links, and embedded workspace assets via a workspace picker
  - WhatsApp number with floating chat button toggle, draft versus published states
- Known Gaps:
  - A single classic template — no template gallery or custom styling

### Portfolio Public View
What the world sees at the user's public address, including subdomain form.
- What works today:
  - Published sections and project detail pages with anchor navigation
  - Visitor language toggle with full right-to-left layout, responsive mobile layout
  - Search-friendly page titles and descriptions, WhatsApp contact button
  - Unpublished pages stay hidden
- Known Gaps:
  - Visitor contact is links and WhatsApp only — there is no contact form

### AI Assistant
In-product drafting help grounded in the workspace's brand.
- What works today:
  - Strategy drafting panel, SWOT insights and generation, and content assistance using brand context
  - Plan-based daily usage limits with usage tracking
- Known Gaps:
  - If the AI provider is unconfigured, the assistant returns canned fallback responses

### Authentication
Email-and-password accounts with workspace invite acceptance.
- What works today:
  - Registration, login, logout, 7-day sessions with server-side revoke
  - Password reset request and update pages, invite acceptance page, first-owner setup page
- Known Gaps:
  - None confirmed

## 4. Public Surfaces

No-login visitors can open revocable share links for strategies, content items, planning documents, calendars, SWOT boards, and files — read-only, with no account required. The public portfolio shows only published sections and projects; unpublished work returns a not-found page. Visitors can switch languages, browse project case studies, and start a WhatsApp chat where the owner enabled it.

## 5. Billing & Plans

Plans are tiered Free, Pro, and Team with limits on workspaces, posts per month, daily AI usage, storage, and publishing rights. Checkout and subscription lifecycle run through Paymob in Egyptian pounds, with trial and grace handling, cancel and reactivate, and automatic Free-plan provisioning. Limits are enforced server-side at creation time (workspaces, monthly posts, publishing rights, AI usage) with upgrade prompts on breach.

## 6. Out of Scope

| Feature | Boundary |
|---|---|
| Stripe / non-EGP billing | Paymob and EGP only |
| LinkedIn, YouTube, Threads publishing | Editor previews only, no connection or publishing |
| Social login, 2FA | Email and password only |
| Invitation and reset emails | Links only; no outgoing email |
| Email verification on signup | Not part of registration |
| Custom portfolio domains | Hosted addresses only |
| Portfolio view analytics | No visitor measurement |
| Portfolio contact form | Links and WhatsApp only |
| Social reach and engagement analytics | Own publishing ledger only |
| Campaign, lead, and referral management UI | No dedicated pages |
| Onboarding tour | Users start from the workspace directory |
| Notification settings page | Alerts are automatic where configured |
| Native mobile apps, public API, comment/DM management, white-label reports | Not in the product |
