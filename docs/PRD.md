# Product Requirements Document
## PortfolioHub — Portfolio Builder Platform

**Version:** 1.0  
**Date:** September 9, 2026  
**Status:** Draft

---

## 1. Executive Summary
PortfolioHub is an integrated portfolio builder platform embedded within the broader MarketOS ecosystem. It is designed to allow professionals, freelancers, and agency owners to easily create, customize, and publish beautiful, multilingual web portfolios. 

Unlike standalone website builders that require manual uploading of case studies and assets, PortfolioHub uniquely bridges the gap between daily operations and self-promotion. By directly integrating with the user's MarketOS workspaces, it allows users to pull in existing marketing strategies, social media content, and planning documents to instantly populate their portfolio with rich, real-world case studies.

---

## 2. Product Vision
To empower marketing professionals and agencies with a seamless, multilingual portfolio builder that directly leverages their existing workspace assets to create stunning, data-rich project showcases effortlessly.

---

## 3. Target Users
- **Freelance Marketers & Strategists:** Need to quickly showcase past client work, brand strategies, and campaign results without spending hours formatting case studies.
- **Agency Owners:** Looking for an integrated way to display agency capabilities, team experience, and client success stories created within MarketOS.
- **Designers & Content Creators:** Seeking a highly customizable, modern, fast-loading digital presence with built-in multi-language support (English/Arabic).

---

## 4. Core Features (what exists today)

### 4.1 — Real-Time Split-Pane Builder
- **What it does:** Provides a side-by-side editing interface where the left panel contains form controls, drag-and-drop lists, and theme settings, while the right panel renders a real-time live preview of the website.
- **User value:** Delivers instant visual feedback without page refreshes, dramatically speeding up the design and data-entry process.
- **Current status:** Fully working

### 4.2 — Dynamic Theming Engine
- **What it does:** Allows users to define custom branding including global primary colors, separate background/text palettes for Light and Dark modes, custom fonts (Inter, Poppins, Raleway, etc.), and logo uploads.
- **User value:** Gives users total control over their personal brand aesthetic without needing to write any CSS code.
- **Current status:** Fully working

### 4.3 — Modular Section Management
- **What it does:** Features a drag-and-drop (`dnd-kit`) interface to reorder core page sections (Hero, About, Experience, Services, Skills, Projects, Footer). Users can also toggle the visibility of individual sections.
- **User value:** Allows for highly personalized storytelling, letting users hide irrelevant sections (e.g., hiding "Services" if they aren't looking for freelance work).
- **Current status:** Fully working

### 4.4 — Native Multilingual Support (EN/AR)
- **What it does:** Provides side-by-side input fields for English and Arabic content across all sections. The live site includes a toggle for visitors to switch languages, with full Right-To-Left (RTL) support.
- **User value:** Critical for users in the MENA region to serve both local and international clients seamlessly from a single portfolio.
- **Current status:** Fully working

### 4.5 — Deep Workspace Integration (MarketOS)
- **What it does:** A "Workspace Picker" allows users to select existing internal assets (Strategies, Planning Documents, Social Posts, Media) and embed them directly into their public portfolio projects.
- **User value:** Acts as a massive time-saver. Users can build rich case studies from the actual work they've already completed on the platform without re-uploading PDFs or rewriting strategy briefs.
- **Current status:** Fully working

### 4.6 — Detailed Project Pages
- **What it does:** Generates dedicated sub-pages (`/u/[username]/projects/[slug]`) for individual portfolio items. These pages can combine external links, text blocks, and embedded workspace assets.
- **User value:** Enables users to present in-depth case studies and project breakdowns rather than just a simple image grid.
- **Current status:** Fully working

### 4.7 — Floating WhatsApp Lead Generation
- **What it does:** A toggleable floating button connected to a specific WhatsApp phone number provided by the user.
- **User value:** Removes friction for prospective clients or employers, enabling instant direct communication.
- **Current status:** Fully working

### 4.8 — Auto-generated Public URLs & SEO
- **What it does:** Automatically generates clean, shareable URLs using the user's handle (`/u/[username]`) and generates basic `<title>` and `<meta description>` tags based on their bio and project details.
- **User value:** Ensures the portfolio looks professional when shared on social media and is readable by search engines.
- **Current status:** Fully working

---

## 5. Feature Completeness Matrix

| Feature | Category | Status | Complexity | Business Value |
|---------|----------|--------|------------|----------------|
| Real-Time Split-Pane Builder | Core Builder | ✅ Done | High | High |
| Section Reordering (Drag & Drop) | Core Builder | ✅ Done | Medium | High |
| Light/Dark Mode Custom Colors | Customization | ✅ Done | Low | Medium |
| Font & Typography Selection | Customization | ✅ Done | Low | Medium |
| Multilingual Content (EN/AR) | Content | ✅ Done | High | High |
| Deep Workspace Integration | Integration | ✅ Done | High | High |
| Floating WhatsApp Button | Lead Gen | ✅ Done | Low | High |
| Profile / Username URL Routing | Publishing | ✅ Done | Medium | High |
| Custom Domain Support | Publishing | ❌ Missing | High | High |
| Multiple Portfolio Templates | Customization | ⚠️ Partial (1 template) | High | High |
| Analytics Tracking | Integrations | ❌ Missing | Medium | Medium |
| Contact Form / Inbox | Lead Gen | ❌ Missing | Medium | Medium |

---

## 6. Pricing Recommendation Input

Based on the implemented database schema (Plans, Subscriptions) and the current feature set, here is how the Portfolio builder could be monetized:

**Free Tier (Growth & Acquisition)**
- Access to the "Classic" template.
- Standard `/u/[username]` URL.
- Up to 3 Project Pages.
- Basic section management (Hero, About, Experience).
- Limit of 1 MarketOS workspace integration per project.

**Pro Tier (Freelancers & Professionals)**
- Unlimited Project Pages.
- Full MarketOS workspace asset embedding.
- Floating WhatsApp Lead Generation button.
- Custom Domains integration.
- Premium Google Fonts and advanced color themes.
- Analytics integration (Google Analytics / Meta Pixel).

**Business Tier (Agencies)**
- Multiple portfolio profiles for agency team members.
- White-labeled footers (Remove "Built with PortfolioHub").
- Advanced SEO metadata controls per project page.
- Direct lead capture forms routed to the MarketOS CRM/Campaigns.

---

## 7. Missing Features / Gaps
While the foundation is strong, a modern portfolio builder needs the following to compete effectively:
- **Custom Domains:** The most glaring omission. Professionals will want `john-doe.com` instead of a `/u/johndoe` path.
- **Template Variety:** Currently, only `ClassicTemplate.tsx` exists. Users expect 3-5 distinct layouts (e.g., minimalist, masonry-heavy, developer-focused).
- **Analytics:** Users need to know who is viewing their portfolio. Simple page view tracking or a place to drop a GA4 ID is missing.
- **Native Contact Form:** Relying on `mailto:` links or WhatsApp is good, but an embedded contact form that feeds into the platform's `Lead` database would drastically increase B2B utility.
- **Draft States:** Project pages are either published or not; there is no robust staging environment for a user to preview changes privately before saving them to the live URL.

---

## 8. Technical Stack Summary
- **Framework:** Next.js 15 (App Router, Server Actions for data mutations).
- **Database:** PostgreSQL accessed via Prisma ORM.
- **Styling:** Tailwind CSS combined with dynamic CSS variables to allow instant user-driven theme updates without recompiling.
- **Asset Management:** Cloudinary integration for lightning-fast image processing and delivery.
- **Interactions:** `dnd-kit` utilized for smooth, accessible drag-and-drop section management.
- **Architecture:** deeply tied to MarketOS via standard user authentication, session management, and relational mapping to Workspace entities.

---

## 9. Competitive Positioning
Compared to standalone tools like **Read.cv**, **Contra**, or **Webflow**, PortfolioHub positions itself as an **Operational Showcase**. 

Because it is built on top of MarketOS, users do not have to double-handle their data. When an agency runs a successful social media campaign or crafts a brand strategy within MarketOS, they can seamlessly attach those actual, live assets to a case study on their portfolio in two clicks. This zero-friction "Work -> Publish" pipeline makes it vastly superior for existing MarketOS users and serves as a powerful acquisition hook for agencies looking for a unified operating system.