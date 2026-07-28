# MarketOS — Refined Product Strategy

---

## The Real MVP Question

Most founders ask: **"What is the minimum version that fulfills my vision?"**

The right question is: **"What is the minimum version someone would pay for?"**

These are different questions. The first produces a roadmap of features. The second produces a roadmap of business outcomes.

This document answers the second question.

---

## Business Pillars

Every phase below serves one of four business objectives.

| Pillar | Objective | Measure |
|---|---|---|
| **Acquire** | Get users to sign up and create a workspace | Signup conversion rate |
| **Value** | Users complete their first meaningful action | Actions per session |
| **Retain** | Users return without being prompted | DAU/MAU, Day-7 retention |
| **Monetize** | Users willingly pay to continue using the product | Conversion to paid, MRR |

A feature that does not serve one of these four pillars does not belong in the MVP.

---

## Milestones

| # | Milestone | Phase | Business Value |
|---|---|---|---|
| M1 | A user can sign up and see an empty workspace | Phase 1 | Ability to test onboarding |
| M2 | A user writes their first post | Phase 2 | Core action validated |
| M3 | Content creation is faster than Google Docs + ChatGPT | Phase 3 | Value perceived by user |
| M4 | A user schedules content on a calendar | Phase 5 | Retention hook installed |
| M5 | Product is production-ready for real users | Phase 6 | Safe to invite strangers |
| M6 | 10 users active for 7+ consecutive days | Phase 7 | Retention proven |
| M7 | A user shares their calendar with someone | Phase 7 | Acquisition loop tested |
| M8 | A user sees a paid plan they want and clicks "Notify me" | Phase 8 | Willingness to pay measured |
| M9 | First post published automatically to Meta | Phase 9 | Premium feature working |
| M10 | First recurring payment received | Phase 10 | Revenue generated |
| M11 | First agency with 3+ users fully onboard | Phase 13+ | Multi-user validated |

Each milestone is a go/no-go decision point. If a milestone fails, stop adding features and fix the problem.

---

## Phases

Each phase ends with a **usable product**. Not a component. Not a partial feature. A product someone can use and potentially pay for.

Design principle: after each phase, the product should be DEMO-ABLE to a stranger without apologizing.

---

### Phase 1 — Auth & Workspace
**Pillar:** Acquire
**Time:** 3 days

**What the user can do after this phase:**
- Register with email + password
- Log in / log out
- Create a workspace (name only)
- Land on an empty page with working navigation

**What exists:**
- Supabase Auth (email/password)
- Workspace CRUD (create, read, rename, soft-delete — MVP: create only)
- Sidebar shell with placeholder items
- Design system skeleton (theme, basic typography, card component, button component)
- Dark/light mode toggle

**What does NOT exist:**
- No content creation
- No AI
- No calendar
- No strategy
- No media
- No dashboard beyond a title

**Why this is valuable alone:**
It's not. But it enables everything else. Without auth and workspace context, nothing else works. This is the foundation.

**Demo-able?** Yes. Show someone: "This is a marketing workspace."

---

### Phase 2 — Content Creation
**Pillar:** Value
**Time:** 4 days

**What the user can do after this phase:**
- Write a post (title + caption + platform selection)
- Set content status (idea → draft → ready)
- See all their content in a list
- Filter by status
- Edit and delete posts
- Autosave on every keystroke

**What exists:**
- Content list (left panel)
- Content editor (right panel)
- CRUD operations
- Status workflow
- Platform selector (Instagram, Facebook, LinkedIn, TikTok, X — text only, no API)

**What does NOT exist:**
- No AI
- No calendar
- No strategy
- No media upload
- No templates

**Why this is valuable alone:**
This replaces Google Docs for writing captions. A freelancer can open MarketOS instead of Google Docs to draft their posts.

**Demo-able?** Yes. "Watch me write a post in MarketOS instead of Google Docs."

---

### Phase 3 — AI Assistance
**Pillar:** Value
**Time:** 4 days

**What the user can do after this phase:**
- Click "Generate caption" and receive 3 AI-written options
- Click "Generate hashtags" and receive 20 relevant hashtags
- Click "Generate hook" and receive 3 opening lines
- Click "Improve writing" to polish their draft

**What exists:**
- AI service abstraction (interface + NaraRouter implementation + mock fallback)
- AI caption generation (reads content context: platform, industry from workspace)
- AI hashtag generation
- AI hook generation
- AI improve/rewrite

**What does NOT exist:**
- No AI in Strategy (Phase 4)
- No AI in Calendar (Phase 5+)
- No advanced AI (content ideas, strategy generation — Phase 4)

**Why this is valuable alone:**
This replaces ChatGPT for caption writing. The 3-tool workflow (Google Docs + ChatGPT + spreadsheet) is now 1 tool.

**Critical rule:** AI must have a mock mode. If NaraRouter is unavailable, the mock returns realistic template responses. Development never blocks on AI availability.

**Demo-able?** Yes. "My AI wrote these captions for a [industry] brand in 3 seconds."

---

### Phase 4 — Strategy
**Pillar:** Value
**Time:** 5 days

**What the user can do after this phase:**
- Quick Start: enter brand name + industry + platform (30 seconds)
- Full Strategy wizard: 4 steps (Brand, Goals/Audience, Voice, AI Review)
- AI generates a brand summary, audience summary, and voice guide
- AI suggestions in Content become contextual (read from Strategy data)

**What exists:**
- Strategy wizard (Quick Start + Full)
- Strategy entity (1:1 with workspace)
- AI Review step
- Strategy completion tracking (0-100%)

**What does NOT exist:**
- No content pillars (Phase 11+)
- No competitor tracking (Phase 11+)
- No brand guidelines storage (merged into Strategy)

**Why this is valuable alone:**
Strategy makes AI smarter. Without it, AI generates generic content. With it, AI writes in the brand's voice, for their audience, about their goals. This is the difference between "helpful" and "indispensable."

**Demo-able?** Yes. "Watch the AI get better after I tell it about my brand."

---

### Phase 5 — Calendar
**Pillar:** Retain
**Time:** 5 days

**What the user can do after this phase:**
- See all content with a scheduled date grouped by day/month
- Set scheduled_at on any content item
- Remove content from schedule (set scheduled_at to null)
- Mark content as "published" manually
- Filter by status/platform
- See stats: scheduled count, published count, draft count

**What exists:**
- Calendar list view (content grouped by date, sorted chronologically)
- Month navigation
- Quick preview drawer on click
- Stats bar
- Filters

**What does NOT exist:**
- No drag-and-drop (Phase 12+)
- No week/day views (Phase 12+)
- No grid view (Phase 12+)
- No publishing API integration (Phase 9)
- No AI scheduling suggestions (Phase 12+)

**Data model decision:**
`scheduled_at` is a column on Content. NOT a separate calendar_events table. The calendar is a view over Content. This saves 40-50% of implementation time.

**Why this is valuable alone:**
This replaces the spreadsheet/calendar where users track publishing dates. It also creates a daily habit: "Open MarketOS to see what posts are scheduled today."

**Demo-able?** Yes. "Here are all my posts for this month, organized by date."

---

### Phase 6 — Product Hardening
**Pillar:** Retain
**Time:** 5 days

**What the user can do after this phase:**
Everything from Phases 1-5, but without friction, errors, or rough edges.

**What this phase covers:**

| Area | What must work |
|---|---|
| Empty states | Every page/list/view explains WHY it's empty and WHAT to do next |
| Error states | Every API failure shows a human-readable message with a recovery action |
| Loading states | Every data fetch shows skeleton placeholders |
| Autosave indicators | "Saving..." / "Saved" feedback on every editable field |
| Toasts | Success, error, and info notifications for all mutations |
| Keyboard | Tab navigation, Enter to submit, Escape to close, arrow keys in lists |
| Mobile | All layouts reflow to mobile widths. No horizontal scroll. No broken layouts |
| Performance | Largest contentful paint under 2 seconds. No render-blocking resources |
| Console | Zero console errors. Zero uncaught promise rejections |
| TypeScript | Zero TS errors (strict mode) |
| Permissions | Every query respects workspace isolation. RLS policies verified |
| Soft delete | Never permanently delete content. Set deleted_at |
| Edge cases | Empty workspace, 1000+ content items, rapid clicking, network offline |
| Responsive sidebar | Sidebar collapses/hides on mobile |

**Why this is valuable alone:**
Without Hardening, MarketOS is a demo. With Hardening, it's a product you can give to a stranger without embarrassment. This is the phase that separates "built a prototype" from "launched a product."

**Demo-able?** Yes. "Try to break it. Try to find a broken state. You won't."

---

### Phase 7 — First Users
**Pillar:** Retain / Acquire
**Time:** 7 days (overlapping with fixes)

**What the user can do after this phase:**
- Use the complete loop: Content → AI → Calendar
- Share a public read-only link to their calendar
- Dashboard shows today's scheduled content and quick stats

**What exists:**
- Dashboard (today's posts, recent activity, quick action buttons)
- Public share link for calendar (read-only, "Powered by MarketOS" footer)

**What this phase is really about:**
- Recruit 10 beta users (freelancers, social media managers from your network)
- Watch them use the product
- Fix every issue they encounter
- Track: do they return after day 1? day 3? day 7?
- Talk to anyone who doesn't return. Ask why.

**Milestone decision:**
- >= 60% Day-7 retention → Proceed to monetization phases
- < 60% Day-7 retention → Stop. Fix retention. Don't build features.

**Demo-able?** Yes. "Here's a working product. 10 people are using it daily."

---

### Phase 8 — Monetization Structure
**Pillar:** Monetize
**Time:** 3 days

**What the user can do after this phase:**
- See their current plan (Free) in Settings
- See what features are locked (publishing, AI limits, workspace limits)
- See pricing for Starter (300 EGP/month) and Pro (600 EGP/month)
- Click "Notify me when billing is ready" to signal purchase intent

**What exists:**
- Plan configuration in database (Free / Starter / Pro with limits)
- Plan limits enforced in UI (lock publishing, cap AI generations per day)
- Settings page showing current plan + upgrade options
- "Notify me" button (stores email in a `leads` table)
- Workspace limit: Free = 1 workspace. Create workspace shows upgrade CTA.

**What does NOT exist:**
- No actual payment processing (Phase 10)
- No Paymob integration (Phase 10)
- No automated plan upgrades (Phase 10)

**Why this is valuable alone:**
This validates willingness to pay WITHOUT building payment infrastructure. If 0 users click "Notify me," the pricing or the product is wrong. Learn this before writing a single Paymob integration.

**Demo-able?** Yes. "This is what you get for free. This is what you pay for."

---

### Phase 9 — Publishing (Meta)
**Pillar:** Monetize
**Time:** 10 days

**What the user can do after this phase:**
- Connect a Facebook/Instagram account via OAuth
- Schedule content for auto-publishing
- View publishing queue (what's waiting to be published)
- View publishing history (what was published, when)
- Retry failed publications
- See publishing status: Queued → Publishing → Published → Failed

**What exists:**
- Meta Graph API integration
- OAuth connection flow
- Publishing queue (reads Content WHERE scheduled_at = today AND status = ready)
- Publishing history table
- Failed post management
- Publishing status tracking on Content items

**What does NOT exist:**
- No LinkedIn/TikTok/X (Phase 14+)
- No bulk publishing (Phase 14+)
- No scheduling optimization (Phase 14+)

**Why this is valuable alone:**
Publishing is the primary upgrade trigger. Free users can create content and schedule it, but they must copy-paste to publish. Paid users get one-click auto-publishing.

**Demo-able?** Yes. "I scheduled this post. MarketOS published it automatically."

---

### Phase 10 — Payments
**Pillar:** Monetize
**Time:** 5 days

**What the user can do after this phase:**
- Pay 300 EGP/month via Paymob
- Instantly unlock Starter features (auto-publishing, more AI, more workspaces)
- Downgrade or cancel subscription
- View payment history and invoices (basic)

**What exists:**
- Paymob payment integration
- Webhook handler for payment confirmation
- Plan upgrade flow (triggers RLS/permission changes)
- Downgrade/cancel flow
- Basic owner view: see subscribers, revenue, payment status

**What does NOT exist:**
- No coupon/discount system (Phase 16+)
- No invoicing/accounting (Phase 16+)
- No prorated billing (Phase 16+)
- No automated email receipts (Phase 16+)

**Why this is valuable alone:**
This is the first revenue. If nobody pays, the business doesn't exist. Learning this early is critical.

**Milestone decision:**
- >= 2 paying users within 30 days → Scale the product
- 0 paying users after 60 days → Fix pricing, add more value, or pivot

**Demo-able?** Yes. "I just paid 300 EGP and unlocked publishing."

---

### Phase 11 — Planning & Campaigns
**Pillar:** Retain
**Time:** 5 days

**What the user can do after this phase:**
- Create campaigns with name, goal, date range, priority
- Assign content to campaigns
- View monthly plan (which campaigns are active, how many posts per campaign)
- Define weekly themes

**What exists:**
- Campaign entity (id, workspace_id, name, goal, start_date, end_date, priority, status)
- Content.campaign_id FK (migrated from text field)
- Planning page (create campaigns, assign to content, view monthly structure)
- Content pillar reference (basic)

**What does NOT exist:**
- No budget tracking (Phase 16+)
- No ROI analysis (Phase 16+)
- No content mix visualization (Phase 12+)
- No AI planning suggestions (Phase 12+)

**Why this is valuable alone:**
Planning makes the product indispensable for agencies managing multiple clients. It replaces Google Sheets for monthly planning.

---

### Phase 12 — Calendar Power
**Pillar:** Retain
**Time:** 5 days

**What the user can do after this phase:**
- Drag-and-drop to reschedule posts on the calendar
- View calendar as week or list (in addition to month)
- AI suggests optimal posting times based on strategy

**What exists:**
- Drag-and-drop in calendar grid view
- Week view
- List view (scrollable timeline)
- AI posting time suggestions

---

### Phase 13 — Media Library
**Pillar:** Retain
**Time:** 5 days

**What the user can do after this phase:**
- Upload images/videos to Cloudinary from within MarketOS
- Browse all uploaded media in a grid
- Attach media to content items
- Reuse media across multiple posts

**What exists:**
- Cloudinary upload widget
- Media entity (id, workspace_id, cloudinary_id, url, filename, mime_type, size)
- Media grid/browser
- Content ↔ Media attachment

---

### Phase 14 — Acquisition Loop
**Pillar:** Acquire
**Time:** 5 days

**What the user can do after this phase:**
Their shared calendar link now includes:
- Brand name and logo
- "Create your own marketing workspace" CTA
- Proper SEO meta tags

**What this phase is about:**
Turning passive sharing into active acquisition. Every shared calendar is a marketing channel.

---

### Phase 15 — Analytics
**Pillar:** Retain
**Time:** 7 days

**What the user can do after this phase:**
- View reach, engagement, and top posts
- See monthly trends
- Read AI-generated insights ("Educational posts perform better than promotional")
- Use insights to improve next month's planning

---

### Phase 16 — Team Features
**Pillar:** Monetize
**Time:** 10 days

**What the user can do after this phase:**
- Invite team members to their workspace
- Assign roles (Editor, Viewer)
- Collaborate on content (basic — no real-time editing, just sharing access)
- Client read-only view (limited)

---

## Product Hardening: Detailed Checklist

This is the checklist applied during Phase 6 AND re-applied before any user-facing release after Phase 6.

| Area | Check |
|---|---|
| Empty state | Every page explains "why is this empty" and "what to do next" |
| Loading state | Every data fetch shows skeleton placeholder matching page layout |
| Error state | Every failure shows human-readable message + recovery action |
| Edge case | Empty workspace tested |
| Edge case | 1000+ items tested |
| Edge case | Rapid double-click tested |
| Edge case | Network offline tested |
| Edge case | Network recovery tested |
| Edge case | Very long text tested |
| Edge case | Very short text tested |
| Edge case | Special characters in names tested |
| Mobile | All layouts reflow on 375px width |
| Mobile | No horizontal scroll |
| Mobile | Touch targets >= 44px |
| Keyboard | Tab order is logical |
| Keyboard | Enter submits forms |
| Keyboard | Escape closes drawers/modals |
| Keyboard | Arrow keys work in lists |
| Accessibility | Visible focus ring on all interactive elements |
| Accessibility | Color contrast >= AA |
| Accessibility | Reduced motion respected |
| Performance | LCP < 2s |
| Performance | No unnecessary re-renders |
| Performance | No render-blocking resources |
| Console | Zero errors |
| Console | Zero unhandled rejections |
| TypeScript | Strict mode. Zero errors |
| Permissions | All RLS policies tested for read/write isolation |
| Permissions | Cross-workspace access returns empty/null |
| Soft delete | Deleting content sets `deleted_at`, never drops rows |
| Notifications | Toast on every create/update/delete |
| Notifications | Toast on every error |
| Autosave | "Saving..." indicator visible on field change |
| Autosave | "Saved" confirmation after debounce |
| Autosave | Offline changes queued (or blocked with message) |

---

## Rejected Ideas (Updated)

Updated based on deeper analysis of business value vs. development cost.

| Idea | Why Rejected | Revisit When |
|---|---|---|
| **Owner Panel (6 pages)** | No users = no need to administer. Supabase Studio is sufficient | You spend >30 min/day on manual admin |
| **Editor / Viewer roles** | Single-player MVP. No team members | First user asks "can I add my assistant?" |
| **AI Assistant page** | AI embedded in workflows is more powerful and less distracting | Users explicitly ask for an AI chat |
| **Brand Hub (separate)** | Strategy already captures all brand data | Users need a dedicated brand asset library |
| **Kanban / Tasks** | Not part of marketing workflow. Many alternatives exist | Users ask for content assignment within teams |
| **Client Portal** | Full sub-product with auth, permissions, UI | 20%+ of users request it |
| **Multiple calendar views** | Month view = 20% effort for 80% of use cases | Users say "I can't plan my week" |
| **Drag-and-drop calendar** | List view = 20% effort for 80% of use cases | Users say "I want to drag posts" |
| **Content pillars as required** | Friction without proven value | Users consistently fill them in |
| **Campaign as full entity** | Text label + migration is faster | Users need structured campaign data |
| **Content templates page** | "Save template" button inside editor is cheaper | Users ask for template library |
| **Advanced analytics** | No published content = nothing to analyze | Users have published 50+ posts |
| **PDF reports** | Not core workflow. Many alternatives exist | Users ask "can I export this?" |
| **LinkedIn/TikTok/X publishing** | Meta is the most common platform | Users ask for other platforms |
| **Recurring posts** | Rare use case for most marketers | Users ask "can I post this every week?" |
| **Client approval workflow** | Requires team features, notifications, UI | First agency requests it |
| **Email notifications** | Premature. Over-engineering without users | Multiple users stop returning |
| **Webhooks / API** | No external services to integrate with | Partners ask for API access |

---

## Documentation Architecture

The product plan is split into three levels, corresponding to three files:

```
Level 1 — Strategic Roadmap
MVP_PLAN.md
Why: Business context, phase strategy, milestones, rejected ideas
Use: Stakeholder alignment, founder decision-making

Level 2 — Execution Roadmap
docs/02-MVP_EXECUTION.md
Why: Each phase broken into components, data model changes, dependencies, time estimates
Use: Engineering planning, resource allocation

Level 3 — Sprint Backlog
docs/03-SPRINTS.md
docs/phases/phase-01/README.md
...
docs/phases/phase-16/README.md
Why: Task-level breakdown per phase, testable units
Use: AI agent instructions, daily development
```

For the AI agent workflow, the execution is:
1. Read MVP_PLAN.md (understand why)
2. Read the target phase file (understand what)
3. Execute each task in the sprint backlog
4. Run QA checklist
5. Mark phase complete

This allows an AI (or developer) to work on Phase 7 without needing to understand the full vision.

---

## Phase Time Summary

| Phase | Name | Days | Pillar |
|---|---|---|---|
| 1 | Auth & Workspace | 3 | Acquire |
| 2 | Content Creation | 4 | Value |
| 3 | AI Assistance | 4 | Value |
| 4 | Strategy | 5 | Value |
| 5 | Calendar | 5 | Retain |
| 6 | Product Hardening | 5 | Retain |
| 7 | First Users + Dashboard + Share | 7 | Retain/Acquire |
| 8 | Monetization Structure | 3 | Monetize |
| 9 | Publishing (Meta) | 10 | Monetize |
| 10 | Payments (Paymob) | 5 | Monetize |
| 11 | Planning & Campaigns | 5 | Retain |
| 12 | Calendar Power (Drag, Views, AI) | 5 | Retain |
| 13 | Media Library | 5 | Retain |
| 14 | Acquisition Loop | 5 | Acquire |
| 15 | Analytics | 7 | Retain |
| 16 | Team Features | 10 | Monetize |

**Total:** ~85 development days.

**Milestone to first paying customer:** Phase 10 completion (~50 days).

**Milestone to first user feedback:** Phase 6 completion (~30 days).
