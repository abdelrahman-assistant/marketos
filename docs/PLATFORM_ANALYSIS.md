# PortfolioHub — Full Platform Analysis

## 1. Platform Overview
MarketOS, marketed as PortfolioHub, is a full content-operations platform for marketing teams, freelancers, and agencies, with an integrated public portfolio builder on top. In plain English: teams get private workspaces where they plan brand strategy, create social posts, schedule them on a calendar, connect real social accounts and publish, while the same work can be repackaged into a public multilingual portfolio site to win new clients. Billing is built around Egyptian Pound plans paid through Paymob, with an admin back-office for user, revenue, and workspace oversight. The product speaks English and Arabic throughout and is designed for the MENA market first.

## 2. Product Areas

### Authentication and Account Management
- **Purpose:** lets people sign up, log in, verify email, reset passwords, and stay logged in across the platform.
- **Key features:** email and password signup and login with referral capture, email verification flow, password reset via emailed token, persistent cookie sessions, profile with display name avatar and bio, sign-out that revokes the session.
- **Data it manages:** user identity, password hashes, sessions, password reset and email verification tokens, basic profile records.
- **Connected to:** everything, since every workspace, subscription, portfolio, and file is owned by a user. Admin login redirects to the admin panel instead of workspaces.
- **Status:** Fully built

### Workspaces and Team Members
- **Purpose:** the central container for all client or brand work, with team collaboration.
- **Key features:** create and rename workspaces with logo and theme color, pause archive or soft-delete workspaces, invite members by email with pending and accepted states, three team roles of admin manager and employee with permission checks, switch active workspace, management dashboard showing post counts member counts and connected platforms.
- **Data it manages:** workspace records with settings and lifecycle timestamps, membership rows with roles invite tokens and acceptance dates.
- **Connected to:** strategy, content, planning, calendar, media, SWOT, tasks, campaigns, publishing accounts, subscriptions, and the portfolio picker that pulls workspace assets.
- **Status:** Fully built

### Strategy Studio
- **Purpose:** builds the brand foundation that all content work references.
- **Key features:** rich strategy editor with brand name industry audience goals voice pillars channels and tone, strategy templates gallery with system and workspace templates, version history, threaded comments, public share links with revocable slugs, quick-start and wizard creation flows, AI-assisted suggestions.
- **Data it manages:** strategy records with large structured fields, templates, shares, comments, versions.
- **Connected to:** calendar suggestions by industry, content creation context, public share pages, portfolio project embeds.
- **Status:** Fully built

### Content and Post Studio
- **Purpose:** creates and reviews actual social posts before they go live.
- **Key features:** multi-platform post composer with live previews for Facebook Instagram LinkedIn TikTok X and Threads, formal review workflow from draft to in-review to approved to ready with changes-requested loop, assignment to team members and reviewers, version history, threaded comments, campaign tagging, scheduled and planned dates.
- **Data it manages:** content rows with title caption platforms status media URLs and review metadata, plus shares comments and versions.
- **Connected to:** calendar display, publishing queue, analytics success rates, media library assets, portfolio embeds.
- **Status:** Fully built

### Planning Documents
- **Purpose:** monthly content plans that turn strategy into a week-by-week schedule.
- **Key features:** planning document library with brand month and color, spreadsheet-style item grid with week date platform content type topic goal pillar campaign and call to action, link from a plan row to a real content item, public share links for clients.
- **Data it manages:** planning documents and their line items, plus revocable share slugs.
- **Connected to:** content items, calendar, public share pages, portfolio picker.
- **Status:** Fully built

### Marketing Calendar
- **Purpose:** single time view of everything scheduled.
- **Key features:** month week and list views with Gulf-country holiday overlays, event creation for posts and custom events with recurrence, drag interactions, quick-create popovers, client-facing public calendar view via share link, AI time-slot suggestions by industry.
- **Data it manages:** calendar events with type dates recurrence and status, plus shared-link slugs.
- **Connected to:** content planned dates, planning items, strategy industry, publishing reminders.
- **Status:** Fully built

### Media and Files Library
- **Purpose:** stores images video and documents used across the platform.
- **Key features:** workspace media library backed by Cloudinary with thumbnails and metadata, personal file uploads for avatars documents and portfolio images with local disk storage for documents, file preview drawer, share-by-token public file pages, delete with Cloudinary cleanup.
- **Data it manages:** workspace media rows with Cloudinary IDs URLs dimensions and sizes, personal media file rows with paths public URLs purposes and share tokens.
- **Connected to:** post composer attachments, strategy covers, portfolio covers logos and galleries, public file share pages.
- **Status:** Fully built

### SWOT Analysis
- **Purpose:** lightweight brand diagnosis inside each workspace.
- **Key features:** four-column board for strengths weaknesses opportunities and threats, card creation with priority tags owner and notes, AI-assisted card generation, insights panel, public share view.
- **Data it manages:** SWOT cards with category priority order and tags.
- **Connected to:** workspaces only, plus public share pages. Not yet wired into strategy generation.
- **Status:** Fully built

### Tasks
- **Purpose:** simple team to-do tracking per workspace.
- **Key features:** task lists with todo in-progress and done states, priorities due dates and assignees, dashboard rollups of open and overdue tasks.
- **Data it manages:** task rows with status priority and assignment references.
- **Connected to:** workspace dashboard metrics and upcoming lists.
- **Status:** Fully built

### Campaigns and Leads
- **Purpose:** groups work under marketing campaigns and captures upgrade interest.
- **Key features:** campaign creation with goal dates priority and status, minimal lead capture storing email and desired plan name.
- **Data it manages:** campaign rows and very thin lead rows with email and plan name only.
- **Connected to:** content can reference a campaign, leads are created from the plans page. No full CRM with contacts pipelines or deal stages exists.
- **Status:** Partially built

### Publishing and Social Integrations
- **Purpose:** connects real social accounts and pushes approved content live.
- **Key features:** OAuth connection for Meta Facebook and Instagram plus TikTok and X, encrypted token storage with refresh and revoke, publishing queue processed by cron with retry and rate limiting, detailed publish logs with platform post IDs URLs and error messages, per-workspace publishing history view.
- **Data it manages:** connected accounts with tokens and status, publish logs with attempt and result data.
- **Connected to:** content status, calendar scheduling, analytics, settings accounts page.
- **Status:** Fully built

### Portfolio Builder
- **Purpose:** turns private workspace output into a public personal brand site.
- **Key features:** split-pane builder with live preview, reorderable sections for hero about experience skills services projects and footer with visibility toggles, theme settings for fonts colors light and dark modes logo and floating WhatsApp and scroll buttons, English and Arabic content with visitor language toggle, project pages with dedicated URLs combining workspace embeds and external links, username-based public URLs with basic search metadata.
- **Data it manages:** user profile with username appearance and localized fields, profile pages and ordered sections, project pages and project items, testimonials and services tables.
- **Connected to:** workspaces through the picker that embeds strategies plans posts and media, media uploads through Cloudinary, public portfolio routes.
- **Status:** Fully built

### Subscriptions and Billing
- **Purpose:** controls what users can do and collects payment in Egyptian Pounds.
- **Key features:** plan catalog with limits, user and workspace subscriptions with trial grace and cancel flows, Paymob checkout creation and HMAC-verified webhook activation, payment and subscription event audit trail, plans display page with upgrade buttons, upgrade prompts on limit hits.
- **Data it manages:** plans, subscriptions, subscription events, payments, leads.
- **Connected to:** workspace creation gating, post creation gating, AI quota gating, publishing display gating, admin revenue views.
- **Status:** Partially built

### Admin Back-Office
- **Purpose:** lets platform operators support users and monitor the business.
- **Key features:** user list with search plan and status, workspace browser, revenue and analytics charts, audit log of admin actions, private notes on users, system settings editor including Paymob keys and signup flags, data export endpoints.
- **Data it manages:** reads across users workspaces subscriptions and payments, writes audit logs notes and settings.
- **Connected to:** all areas in read-only fashion plus subscription plan edits.
- **Status:** Fully built

### Notifications and Automation
- **Purpose:** reminds teams about upcoming posts and keeps subscriptions clean.
- **Key features:** push notifications via Firebase Cloud Messaging with per-user tokens, scheduled-post reminders sent shortly before planned time, cron jobs for publishing queue subscription expiry downgrades and reminders, token registration endpoint.
- **Data it manages:** FCM tokens, cron execution results, queued publish attempts.
- **Connected to:** content scheduling, subscriptions, publishing.
- **Status:** Fully built

### Public Sharing and Marketing Site
- **Purpose:** everything a non-logged-in visitor sees.
- **Key features:** marketing homepage with features pricing testimonials and contact form, public strategy planning content calendar SWOT and file share pages with revocable links, public portfolio and project pages, legal pages for privacy terms and data deletion, sitemap and robots for search engines.
- **Data it manages:** no new data, renders existing shared records by slug or token.
- **Connected to:** strategy content planning calendar SWOT files and portfolio areas.
- **Status:** Fully built

## 3. The Workspace — Deep Dive
A Workspace is a private container for one brand or client. Inside one workspace a user can write brand strategies, build monthly plans, compose and review social posts, manage a marketing calendar with holidays, store media, run SWOT cards, track tasks, group work into campaigns, connect Facebook Instagram TikTok and X accounts, publish or schedule posts, view publishing analytics, invite teammates, and share read-only links with clients. Creation requires a name and optional description logo and theme color. Owners automatically become admins and can invite others as admin manager or employee with escalating permissions. Lifecycle states include active paused archived and soft-deleted, with suspension and archive timestamps driving the management view. Limits come from the billing plan: the seeded catalog allows 1 workspace on free, 5 on pro, and 25 on team, and creation is hard-blocked when the owner already owns that many active workspaces. Membership in someone else's workspace does not count against the invitee's own limit.

## 4. The Portfolio Builder — Deep Dive
The builder lives at the profile builder route and is restricted to users who own or administer at least one workspace. Opening it auto-creates a portfolio profile with a URL-safe username plus a home page seeded with hero about experience skills services projects and footer sections. The left panel edits identity appearance sections and projects while the right panel renders the same Classic template used by the public site, so what is seen is what gets published. Sections are reordered by drag and drop and hidden by visibility toggle, with a migration that converts any legacy contact section into the newer footer section. Theming covers font family, separate light and dark background and text colors, global primary border and focus colors, navbar logo upload, and toggles for scroll-to-top and WhatsApp buttons with phone number. Every major text field stores English and Arabic variants and visitors can switch languages with right-to-left layout support. Projects are the differentiator: each project page gets its own slug and dedicated public URL and can embed live workspace strategies plans posts and media through a picker limited to workspaces the user owns or administers, mixed with external links text blocks and images. Publishing is immediate on save with path revalidation, and public pages expose title and description metadata. Only one visual template exists today, and there is no custom domain, no draft preview separate from live, and no portfolio-specific usage caps.

## 5. Subscription & Limits System
The database defines a Plan table with name price in Egyptian Pounds, workspace limit, posts per month, AI generations per day, storage in megabytes, a publishing flag, trial days, sort order, and a flexible features object. The seed creates free at zero with 1 workspace 30 posts 50 AI calls and 500 megabytes without publishing, pro at 350 with 5 workspaces 500 posts 1000 AI calls and 10 gigabytes with publishing, and team at 900 with 25 workspaces 5000 posts 5000 AI calls and 50 gigabytes with publishing. Subscriptions tie a user and optionally a workspace to a plan with active pending trial canceled and expired states plus trial grace and expiry timestamps and Paymob payment references, while every lifecycle change writes a subscription event and every successful charge writes a payment row. Enforced in code today are workspace creation caps, monthly post creation caps per workspace, and AI generation quotas, plus auto-creation of a free subscription on first use so gated flows never crash. Stored but not strictly enforced are storage megabytes which is computed from media URL counts but never blocks uploads, and the publishing flag which hides or labels scheduled publishing in the interface but does not hard-block the publishing queue in all paths. Portfolio counts, project counts, custom domains, and per-template entitlements have no checks at all.

## 6. User Journey
A new visitor lands on the marketing site, reads features and pricing, and registers with email password and display name with an optional referral code. They land in the workspace list with zero workspaces and are prompted to create their first one, which succeeds because the free plan allows one. Inside the workspace they can immediately build a strategy from a template, draft posts in Post Studio, upload media, create a monthly plan, and view the calendar, all without paying. The first walls appear naturally: creating a second workspace is rejected with an upgrade prompt, creating more than 30 posts in a calendar month is rejected, heavy AI use exhausts the daily quota, and scheduled publishing is presented as a paid capability. Upgrading means visiting the plans page, choosing pro or team, getting redirected to a Paymob iframe checkout, and returning after the webhook flips the subscription to active with a 30-day expiry. Separately, any workspace owner or admin can open the portfolio builder, claim a username, fill in bilingual content, embed workspace work into project pages, and instantly share a public portfolio link. If payment lapses or a subscription is canceled, a grace period applies before a nightly job downgrades the account back to free.

## 7. Integration Map
| Integration | Purpose | Status |
|-------------|---------|--------|
| Meta Facebook and Instagram OAuth and Graph publishing | Connect pages and publish posts and reels | Active |
| TikTok Login Kit and video publish | Connect accounts and publish videos | Active |
| X OAuth 2.0 and tweet publishing | Connect accounts and post tweets | Active |
| Cloudinary unsigned uploads | Host portfolio logos covers avatars and workspace media | Active |
| Local disk uploads | Store PDFs and office documents for personal files | Active |
| Paymob checkout and webhooks | Collect Egyptian Pound card payments and activate plans | Active |
| Firebase Cloud Messaging | Send push reminders for scheduled posts | Partial |
| Nara router AI service | Generate content suggestions and SWOT ideas | Partial |
| Mock AI provider | Fallback suggestions when no AI endpoint is configured | Active |
| Gulf holiday datasets | Show public holidays on the marketing calendar | Active |
| WhatsApp floating button | Deep link visitors to a chat with the portfolio owner | Active |
| Search engine metadata sitemap and robots | Index public portfolios and share pages | Active |
| Analytics pixels or portfolio view tracking | Measure portfolio traffic | Unused |
| Custom domains for portfolios | Serve portfolios on user-owned domains | Unused |

## 8. Pricing Architecture — What the Code Supports Today
Already built is a complete plan-gated foundation: a plan table with numeric limits and a publishing boolean, user-level and workspace-level subscriptions with trial and grace fields, automatic free-plan provisioning, hard enforcement of workspace counts and monthly post counts and AI quotas, a Paymob integration that creates orders and activates subscriptions on verified webhooks, a full event and payment ledger the admin panel can report on, and interface elements that show current usage against plan labels. The payment creation endpoint only accepts starter and pro names with hardcoded cent amounts that do not match the seeded free pro and team rows, and the plans interface only displays free and pro, so the team tier exists in the database but cannot be purchased without code changes. Missing before paid launch are alignment of Paymob amounts with the real catalog, a team checkout path, storage enforcement or overage handling, strict server-side publishing enforcement tied to the flag, portfolio-specific entitlements such as project counts templates and custom domains, self-serve invoices and receipts, and proration or upgrade and downgrade math beyond a simple 30-day renewal.

## 9. Gaps & Recommendations
Do not sell paid plans until Paymob plan names and cent amounts match the seeded plans and the team tier is purchasable and tested end to end with successful failed and expired webhooks. Add real storage accounting based on bytes rather than media URL estimates and enforce it at upload time with a clear upgrade message. Harden publishing so the publishing flag is checked on every queue entry point, not just displayed in settings. Decide and implement portfolio entitlements before marketing them, including how many projects are free, whether embeds count against limits, and whether custom domains are pro-only. Replace the thin lead table with a real lightweight CRM or remove campaign lead promises from sales material, since today it stores only email and plan name. Finish the notification story by confirming Firebase keys reminder delivery and user notification preferences, because silent cron failures will erode trust. Add portfolio analytics, a contact capture form that feeds back into the workspace, at least two more templates, and a true draft versus published workflow so users can iterate privately. Finally, clean up the owner placeholder page, reconcile the two overlapping subscription helpers into one source of truth, and add visible usage meters for workspaces posts AI calls and storage so users see the wall before they hit it.
