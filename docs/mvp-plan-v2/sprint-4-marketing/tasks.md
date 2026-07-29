# Sprint 4 — Implementation Tasks

## Phase A: Branded Share Page (Day 1)

- [ ] Update share page: display workspace name prominently
- [ ] Display workspace logo (from strategy) or initials fallback
- [ ] Calendar renders below brand identity
- [ ] "Powered by MarketOS" footer (small, professional)
- [ ] CTA button: "Create your own marketing workspace" → `/register`
- [ ] Verify SSR: content visible in page source
- [ ] Responsive: looks good on mobile and desktop

## Phase B: SEO Meta Tags (Day 1-2)

- [ ] Add Open Graph tags to share page layout:
  - `og:title` — workspace name + "Content Calendar"
  - `og:description` — "View [workspace]'s content calendar powered by MarketOS"
  - `og:image` — brand logo or default MarketOS OG image
  - `og:url` — canonical share URL
  - `og:type` — website
- [ ] Add Twitter Card tags (summary_large_image)
- [ ] Generate a static default OG image (MarketOS logo + gradient background)
- [ ] Test with Meta Sharing Debugger

## Phase C: Structured Data (Day 2)

- [ ] Add JSON-LD to share page:
  - `@type`: WebPage
  - `name`: workspace content calendar
  - `description`: brief description
  - `publisher`: MarketOS
- [ ] Verify with Google Rich Results Test

## Phase D: robots.txt + sitemap (Day 2)

- [ ] Create `src/app/robots.ts` — allow all crawlers, point to sitemap
- [ ] Create `src/app/sitemap.ts` — list public share pages (or dynamic generation)
- [ ] For MVP: include static pages + recent active share slugs

## Phase E: Landing Page (Day 3)

- [ ] Create basic landing page at `/` (or enhance existing `src/app/page.tsx`):
  - Hero: "MarketOS — Marketing Workspace for Content Creators"
  - Feature highlights (3-4 cards): AI Writing, Content Calendar, Auto-Publishing, Team Collaboration
  - Pricing section link
  - CTA: "Start for free" → `/register`
- [ ] Responsive: looks good on mobile
- [ ] SSR: fast initial load

## Phase F: QA (Day 3)

- [ ] Walk through: share link → branded page → CTA → register
- [ ] Test Open Graph with Meta Debugger
- [ ] Test robots.txt and sitemap.xml are accessible
- [ ] Run `tsc --noEmit` and fix errors
- [ ] Run QA checklist
