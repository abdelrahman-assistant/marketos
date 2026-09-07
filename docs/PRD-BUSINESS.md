# MarketOS — Product Requirements Document (Business View)

> Version: 1.0
> Status: Active
> Last Updated: 2026-09-04
> Product Name: **MarketOS** (user-facing brand: **PortfolioHub**)

---

## 1. Executive Summary

**MarketOS** is a multi-tenant SaaS platform that replaces the fragmented marketing workflow — Notion, Google Docs, Sheets, Canva, WhatsApp, Meta Business Suite, ChatGPT, and Trello — with a single unified workspace for content creators, freelancers, and small marketing agencies.

The platform covers the full marketing lifecycle: **strategy → planning → content creation → review → scheduling → publishing → analytics**, all within one workspace. It integrates directly with Meta (Facebook/Instagram), X (Twitter), and TikTok for auto-publishing, and includes AI assistance, team collaboration, and subscription billing.

**Current status:** MVP is functionally complete with 40+ database models, 100+ React components, and full publishing/payment integrations. The platform is deployed via Docker and ready for production launch.

**Target market:** Freelancers, social media managers, content creators, and small marketing agencies — primarily in the Egypt/MENA region, expanding globally.

---

## 2. Business Problem

### 2.1 The Pain

Marketing professionals and small teams operate across **6–9 disconnected tools** daily:

| Current Workflow | Pain Point |
|---|---|
| Notion / Google Docs | Strategy documents scattered, no connection to execution |
| Google Sheets | Content plans live in spreadsheets, disconnected from calendar |
| Canva | Visuals created in isolation, not linked to campaigns |
| WhatsApp | Client communication lost in chat threads |
| ChatGPT | AI-generated content without brand/campaign context |
| Meta Business Suite | Publishing limited to Meta platforms, no cross-platform view |
| Trello / Asana | Task management disconnected from content workflow |
| Google Drive | Files spread across folders, no single source of truth |
| PDF Reports | Manual reporting takes hours, data is stale by delivery |

### 2.2 The Cost

- **Time waste:** 2–3 hours/day switching between tools and re-explaining context
- **Lost work:** Ideas, files, and versions disappear across tools
- **Client friction:** "Where is the latest version?" is the #1 client complaint
- **Revenue leakage:** Manual processes slow down output, limiting how many clients a freelancer can manage
- **Brand inconsistency:** No single source of truth for brand voice, guidelines, or strategy

### 2.3 The Opportunity

- **85M+** freelancers and small agencies worldwide manage social media content
- **MENA region** has 15M+ active social media managers with limited localized tooling
- Existing tools (Buffer, Hootsuite, Later) focus on scheduling — they don't cover strategy, planning, or collaboration
- No major player combines **workspace management + strategy + publishing + billing** in one product for this segment

---

## 3. Target Market & Customer Segments

### 3.1 Primary Segments

| Segment | Profile | Size Estimate | Willingness to Pay |
|---|---|---|---|
| **Solo Freelancers** | 1–5 social accounts, personal brand, 1–3 clients | 30M globally | $10–30/mo |
| **Social Media Managers** | Manage 5–20 accounts, 3–10 clients, full-time role | 15M globally | $20–50/mo |
| **Small Agencies (2–10 people)** | Multiple clients, team collaboration, approval workflows | 2M globally | $50–150/mo |
| **Content Creators** | Personal brand, monetization-focused, need consistency | 50M globally | $10–30/mo |

### 3.2 Secondary Segments

| Segment | Profile | Opportunity |
|---|---|---|
| **Brand Managers** | In-house marketing teams at startups/SMBs | Internal workspace for campaign management |
| **Marketing Consultants** | Strategy-first, need to deliver plans to clients | Client-facing shareable strategy documents |
| **Creative Studios** | Design + content + strategy under one roof | Multi-workspace for each client brand |

### 3.3 Geographic Focus

| Phase | Region | Rationale |
|---|---|---|
| **Phase 1 (Launch)** | Egypt | Localized payments (Paymob/EGP), founder's market, high freelancer density |
| **Phase 2 (Growth)** | MENA (Saudi, UAE, Kuwait) | High social media spend, English + Arabic i18n ready |
| **Phase 3 (Scale)** | Global (English-speaking) | Product-market fit validated, Stripe for international payments |

---

## 4. Business Model & Revenue Strategy

### 4.1 Pricing Tiers

| Plan | Price (EGP/mo) | Price (USD/mo est.) | Target Segment | Key Differentiators |
|---|---|---|---|---|
| **Free** | 0 | 0 | Solo creators, trial users | 1 workspace, 30 posts/mo, 500 MB storage, no publishing |
| **Pro** | 350 | ~$7 | Freelancers, SMMs | 5 workspaces, 500 posts/mo, auto-publishing, 10 GB, 1K AI/day |
| **Team** | 900 | ~$18 | Agencies, teams | 25 workspaces, 5K posts/mo, 50 GB, 5K AI/day, team approvals |

### 4.2 Revenue Model

**Primary: Subscription SaaS (recurring monthly/annual)**

- Free → Pro conversion is the primary revenue lever
- Pro → Team upgrade for growing agencies
- Annual billing discount (not yet implemented — roadmap item)

**Secondary revenue streams (future):**

| Stream | Description | Timeline |
|---|---|---|
| **Add-on storage** | Extra GB beyond plan limits | Post-launch |
| **AI credit packs** | Beyond daily AI limits | Post-launch |
| **White-label reports** | Branded client reports | Phase 3 |
| **Marketplace** | Strategy templates, content calendars sold by creators | Phase 4 |
| **Enterprise** | Custom deployment, SSO, dedicated support | Phase 5 |

### 4.3 Free Plan Philosophy

> "Free users should receive real value. Even if they never publish a single post."

The free plan is designed to become the user's **daily workspace**. If users organize their marketing work inside MarketOS, they will eventually pay for automation (publishing, AI, team features). The free plan is a **growth engine**, not a limitation.

### 4.4 Unit Economics Targets

| Metric | Target | Rationale |
|---|---|---|
| **CAC (Customer Acquisition Cost)** | <$15 | Content marketing + referrals (low paid acquisition) |
| **LTV (Lifetime Value)** | >$180 | 6+ month average retention at Pro tier |
| **LTV:CAC Ratio** | >12:1 | Healthy SaaS economics |
| **Payback Period** | <2 months | Pro tier covers CAC in <2 billing cycles |
| **Gross Margin** | >85% | Infrastructure costs are minimal (self-hosted) |
| **Monthly Churn** | <5% | Workspace lock-in + content history retention |

---

## 5. Value Proposition & Competitive Positioning

### 5.1 Core Value Proposition

> **"The Operating System for Marketing Teams"**
>
> One workspace. One source of truth. From strategy to publishing.

### 5.2 Why We Win

| vs. Competitor | Their Gap | Our Advantage |
|---|---|---|
| **Buffer / Hootsuite / Later** | Scheduling only — no strategy, planning, or collaboration | Full lifecycle: strategy → planning → content → publishing → analytics |
| **Notion / ClickUp** | Generic workspace — not purpose-built for marketing | Marketing-specific workflows, social integrations, AI assistance |
| **Canva** | Visual creation only — no publishing or strategy | Integrated workflow where visuals feed directly into posts |
| **Meta Business Suite** | Meta-only, no cross-platform, no strategy layer | Cross-platform (Meta + X + TikTok) + strategy + planning |
| **ChatGPT** | No context about brand, campaign, or audience | Context-aware AI that knows the workspace's strategy, brand, and history |

### 5.3 Key Differentiators

1. **Workspace-first architecture** — Every document, post, file, and discussion belongs to a workspace. Never lose work.
2. **Strategy before content** — Built-in strategy studio with templates, AI drafting, and brand guidelines enforcement.
3. **Planning before calendar** — Monthly planning documents drive the calendar, not the other way around.
4. **Context-aware AI** — AI knows the brand, audience, campaign, and content pillars. No generic outputs.
5. **One-click publishing** — Connect social accounts once, publish everywhere with one click.
6. **Client collaboration** — Share strategies, content, and calendars with clients via public links. No login required.
7. **Regional pricing** — EGP pricing via Paymob for MENA market. Global pricing via Stripe.

### 5.4 Positioning Statement

> For **freelancers and small marketing teams** who manage multiple social platforms and clients, **MarketOS** is the **marketing workspace** that **replaces 6–9 disconnected tools with one platform**. Unlike **Buffer, Notion, or Canva**, MarketOS provides **strategy, planning, content creation, publishing, and analytics in a single workspace** with **context-aware AI assistance** and **cross-platform publishing**.

---

## 6. Product Scope — Business Features

### 6.1 Core Modules (MVP — Complete)

| Module | Business Value | Status |
|---|---|---|
| **Workspaces** | Multi-client/brand management under one account | Complete |
| **Strategy Studio** | Build marketing strategy with AI assistance, share with clients | Complete |
| **SWOT Analysis** | Visual strategic analysis board with AI-generated insights | Complete |
| **Planning** | Monthly content plans with platform/topic/goal mapping | Complete |
| **Content Library** | Centralized content repository across all formats | Complete |
| **Post Studio** | Platform-specific content editor with live previews | Complete |
| **Calendar** | Visual content calendar with scheduling and filters | Complete |
| **Media Library** | Cloud-based media storage with folder organization | Complete |
| **Tasks** | Kanban + list views for team task management | Complete |
| **Campaigns** | Group content by campaign, track goals and leads | Complete |
| **Publishing** | Auto-publish to Meta, X, TikTok via OAuth | Complete |
| **Analytics** | Publishing success rates, platform breakdown, AI insights | Complete |
| **Payments** | Paymob checkout, subscription lifecycle, plan management | Complete |
| **Team Management** | Invite members, role-based access (Owner/Admin/Editor/Viewer) | Complete |
| **Public Sharing** | Share strategy, content, calendar via public links | Complete |
| **Admin Panel** | User/workspace management, audit log, revenue view | Complete |
| **Public Portfolio** | User profiles at `/u/[username]`, testimonials, services | Complete |
| **Push Notifications** | Firebase Cloud Messaging for publish success/failure | Complete |
| **i18n** | English + Arabic language support | Complete |

### 6.2 Feature Prioritization (MoSCoW)

#### Must Have (Launch)
- User registration, login, workspace creation
- Strategy creation with AI assistance
- Content creation with platform-specific previews
- Social account connection (Meta, X, TikTok)
- Scheduled publishing with queue processing
- Subscription billing (Paymob for Egypt)
- Team member invitation and roles
- Dashboard with daily overview
- Public share links for client review

#### Should Have (Post-Launch)
- Advanced analytics (per-platform reach/engagement)
- Content approval workflows
- Recurring calendar events
- Campaign ROI tracking
- Client portal (dedicated client login)
- Content versioning and audit trail

#### Could Have (Growth Phase)
- White-label client reports
- Strategy template marketplace
- AI content generation with brand voice training
- Bulk content operations (schedule 50 posts at once)
- API access for integrations
- Webhook support for custom workflows

#### Won't Have (Explicitly Excluded)
- Native mobile apps (web only, responsive)
- Social engagement inbox (beyond publishing)
- Custom payment gateway (using Stripe/Paymob)
- Real-time social listening
- Video editing capabilities
- Full project management (Gantt charts, time tracking)

---

## 7. Go-to-Market Strategy

### 7.1 Launch Strategy

| Phase | Timeline | Focus | Channels |
|---|---|---|---|
| **Soft Launch** | Weeks 1–2 | Beta users, feedback collection | Direct outreach, freelancer communities |
| **Public Launch** | Weeks 3–4 | Egypt market, Arabic content | Social media, LinkedIn, Twitter, freelancer groups |
| **Growth** | Months 2–6 | MENA expansion, content marketing | SEO, YouTube tutorials, partnerships |

### 7.2 Acquisition Channels

| Channel | Strategy | Expected CAC |
|---|---|---|
| **Content Marketing** | Blog posts on marketing workflows, tool comparisons | $5–10 |
| **Social Media** | Twitter/LinkedIn thought leadership, demo videos | $8–15 |
| **SEO** | "marketing workspace," "content calendar tool" keywords | $3–8 |
| **Referral Program** | Built-in referral tracking, rewards for invites | $5–12 |
| **Community** | Facebook groups, freelancer forums, Arabic marketing communities | $3–7 |
| **Partnerships** | Marketing agencies, co-working spaces, bootcamps | $10–20 |

### 7.3 Activation Funnel

```
Visitor → Sign Up → Create Workspace → Connect Social Account → Create First Post → Publish → Subscribe
   ↓          ↓              ↓                    ↓                   ↓              ↓           ↓
  Landing   Free Plan    Onboarding           Aha Moment         Value Realized   Revenue
```

**Key activation metrics:**
- Sign-up to workspace creation: >80%
- Workspace to first post: >60%
- First post to publish: >40%
- Publish to subscription: >15%

### 7.4 Retention Strategy

| Lever | Implementation |
|---|---|
| **Content lock-in** | All strategy, planning, and content lives in the workspace |
| **Team adoption** | Invite colleagues → network effect → harder to leave |
| **Client dependencies** | Clients access shared links → switching cost increases |
| **AI context** | AI learns brand voice over time → better with usage |
| **Publishing schedule** | Scheduled posts create daily habit → regular login |
| **Push notifications** | Publish success/failure alerts → re-engagement |

---

## 8. Success Metrics & KPIs

### 8.1 North Star Metric

> **Weekly Active Workspaces with at least 1 published post**

This metric captures: user activation, content creation, and publishing adoption — the core value loop.

### 8.2 Business KPIs

| Category | Metric | Target (Month 3) | Target (Month 6) | Target (Month 12) |
|---|---|---|---|---|
| **Growth** | Registered users | 500 | 2,000 | 10,000 |
| **Growth** | Active workspaces | 200 | 800 | 4,000 |
| **Activation** | Sign-up → first publish | 25% | 35% | 45% |
| **Revenue** | Paying subscribers | 25 | 150 | 800 |
| **Revenue** | MRR (Monthly Recurring Revenue) | 8,750 EGP | 52,500 EGP | 280,000 EGP |
| **Revenue** | ARPU (Avg Revenue Per User) | 350 EGP | 350 EGP | 350 EGP |
| **Retention** | Monthly churn | <8% | <5% | <4% |
| **Retention** | DAU/MAU ratio | 15% | 25% | 35% |
| **Publishing** | Posts published/week | 500 | 3,000 | 20,000 |
| **Publishing** | Publish success rate | >95% | >98% | >99% |
| **Engagement** | Avg session duration | 8 min | 12 min | 15 min |
| **Support** | Tickets per 100 users | <10 | <5 | <3 |

### 8.3 Technical Health Metrics

| Metric | Target |
|---|---|
| **Uptime** | >99.9% |
| **API response time (p95)** | <500ms |
| **Page load time (LCP)** | <2s |
| **Publish queue latency** | <5 min from scheduled time |
| **Error rate** | <0.1% |

---

## 9. Financial Projections

### 9.1 Revenue Model (12-Month)

| Month | Free Users | Pro Subs | Team Subs | MRR (EGP) | Cumulative Revenue |
|---|---|---|---|---|---|
| 1 | 100 | 5 | 0 | 1,750 | 1,750 |
| 2 | 200 | 10 | 1 | 4,400 | 6,150 |
| 3 | 400 | 25 | 3 | 11,500 | 17,650 |
| 6 | 1,200 | 100 | 10 | 44,000 | 150,000 |
| 9 | 2,500 | 250 | 25 | 110,000 | 480,000 |
| 12 | 5,000 | 500 | 50 | 220,000 | 1,200,000 |

*Assumptions: 5% free-to-pro conversion, 10% of pro upgrade to team, 5% monthly churn, 90% retention on Team plan.*

### 9.2 Cost Structure

| Category | Monthly Cost (Est.) | Notes |
|---|---|---|
| **Infrastructure** | $50–200 | VPS + Docker (self-hosted, minimal cloud costs) |
| **Cloudinary** | $0–89 | Free tier → Plus plan as usage grows |
| **Firebase** | $0 | Free tier covers push notifications |
| **AI (NaraRouter)** | $50–200 | Depends on usage, can scale with revenue |
| **Domain + SSL** | $15 | Annual domain, free SSL (Cloudflare) |
| **Total Fixed** | ~$100–500/mo | Extremely lean infrastructure |

### 9.3 Break-Even Analysis

- **Fixed costs:** ~$300/mo (conservative estimate)
- **Pro plan margin:** ~$340/EGP per subscriber (97% margin)
- **Break-even point:** ~1 paying subscriber covers fixed costs
- **Target profitability:** Month 3 (with 25+ paying subscribers)

---

## 10. Risks & Mitigation

### 10.1 Business Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Low adoption** | Medium | High | Free plan reduces barrier; content marketing + community building |
| **High churn** | Medium | High | Workspace lock-in, team adoption, publishing habit formation |
| **Platform API changes** | Medium | High | Abstract social integrations; monitor Meta/X/TikTok developer blogs |
| **Payment fraud** | Low | Medium | Idempotent webhooks, subscription validation, Paymob fraud tools |
| **Competitor response** | High | Medium | Speed of execution, workspace-first differentiator, regional pricing |
| **Regulatory (data privacy)** | Low | Medium | GDPR-ready architecture, data residency options planned |

### 10.2 Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **OAuth token expiry** | High | Medium | Automated token refresh, retry with backoff, user re-auth prompts |
| **Publishing queue failures** | Medium | High | Redis distributed lock, exponential backoff, max 3 retries, FCM alerts |
| **Single-server scaling** | Medium | Medium | Docker Compose for now; Redis for queue; plan for horizontal scaling |
| **Database performance** | Low | Medium | Indexed queries, soft deletes, connection pooling |
| **Third-party outages** | Low | High | Graceful degradation, retry queues, user notification |

---

## 11. Roadmap

### 11.1 Phase Overview

| Phase | Timeline | Focus | Revenue Impact |
|---|---|---|---|
| **Phase 1: Launch** | Weeks 1–4 | Production deployment, Egypt market, soft launch | First paying users |
| **Phase 2: Growth** | Months 2–3 | MENA expansion, content marketing, referral program | MRR growth |
| **Phase 3: Scale** | Months 4–6 | Global English market, Stripe integration, advanced features | 10x revenue |
| **Phase 4: Enterprise** | Months 7–12 | Team features, white-label, API, marketplace | Enterprise revenue |

### 11.2 Phase 1 — Launch (Current Priority)

| Milestone | Status | Timeline |
|---|---|---|
| MVP feature-complete | Complete | Done |
| Docker deployment working | Complete | Done |
| Production domain + SSL | Pending | Week 1 |
| Paymob live keys | Pending | Week 1 |
| Beta user testing (10 users) | Pending | Weeks 1–2 |
| Public launch | Pending | Weeks 3–4 |
| First 25 paying subscribers | Pending | Week 4 |

### 11.3 Phase 2 — Growth (Months 2–3)

| Feature | Business Value |
|---|---|
| Advanced analytics (reach/engagement) | Retention + upgrade driver |
| Content approval workflows | Agency/team adoption |
| Client portal (dedicated login) | Higher willingness to pay |
| Arabic-first landing page + SEO | MENA market penetration |
| Referral program rewards | Viral growth loop |
| Annual billing discounts | Revenue predictability |

### 11.4 Phase 3 — Scale (Months 4–6)

| Feature | Business Value |
|---|---|
| Stripe global payments | International market access |
| White-label client reports | Premium pricing justification |
| Strategy template marketplace | New revenue stream |
| Bulk content operations | Agency efficiency |
| API access | Integration partnerships |
| Content versioning + audit trail | Enterprise compliance |

---

## 12. Open Questions & Decisions Needed

| # | Question | Options | Decision Needed By |
|---|---|---|---|
| 1 | **Launch market:** Egypt first or global? | Egypt (Paymob) vs. Global (Stripe) | Launch |
| 2 | **Free plan limits:** Are current limits right? | 30 posts/mo vs. unlimited (no publishing) | Launch |
| 3 | **Trial period:** Offer free Pro trial? | 7-day vs. 14-day vs. none | Launch |
| 4 | **Annual pricing:** Launch with annual plans? | Yes (10–20% discount) vs. monthly only | Month 2 |
| 5 | **Referral rewards:** What do referrers get? | Free Pro month vs. credits vs. nothing | Month 2 |
| 6 | **Mobile:** Build PWA or native? | PWA (fast) vs. Native (better UX) | Month 6 |
| 7 | **Enterprise tier:** When to introduce? | Month 6 vs. Month 12 | Month 6 |
| 8 | **Marketplace:** When to launch template marketplace? | Month 6 vs. Month 12 | Month 6 |

---

## 13. Appendix

### 13.1 Tech Stack Summary

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, Framer Motion |
| Backend | Next.js API Routes, Server Actions |
| Database | PostgreSQL 16 (Docker) |
| ORM | Prisma 5 |
| Auth | Custom JWT (jose + bcryptjs) |
| Media | Cloudinary |
| Push | Firebase Cloud Messaging |
| Payments | Paymob (MENA) + Stripe (Global) |
| AI | NaraRouter |
| Queue | Redis 7 (Docker) |
| Deploy | Docker Compose (VPS) |

### 13.2 Database Schema (40+ Models)

Auth & Users, Workspaces, Content, Content Library, Strategy, Planning, Calendar, Tasks, Campaigns, SWOT, Integrations, Media, Subscriptions, Billing, Admin System, Portfolio, Referrals.

### 13.3 Key Files

| Document | Path |
|---|---|
| Technical PRD | `PRD.md` |
| Business PRD | `PRD-BUSINESS.md` (this file) |
| Product Vision | `docs/Docs/Product Vision.md` |
| MVP Roadmap | `docs/mvp-plan-v2/ROADMAP.md` |
| Master Context | `docs/Docs/MarketOS — Master Context.md` |
| Design System | `docs/portfoliohub-design-system.md` |

---

*This document is a living artifact. Update as business decisions are made and market feedback is received.*
