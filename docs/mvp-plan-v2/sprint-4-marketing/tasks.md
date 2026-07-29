# Sprint 4 — Implementation Tasks

## Phase A: Branded Share Page (Day 1)

- [x] Update share page: display workspace name prominently
- [x] Display workspace logo (from strategy) or initials fallback
- [x] Calendar renders below brand identity
- [x] "Powered by MarketOS" footer (small, professional)
- [x] CTA button: "Create your own marketing workspace" → `/register`
- [x] Verify SSR: content visible in page source
- [x] Responsive: looks good on mobile and desktop

## Phase B: SEO Meta Tags (Day 1-2)

- [x] Add Open Graph tags to share page layout (og:title, og:description, og:image — brand logo, og:url, og:type)
- [x] Add Twitter Card tags (summary_large_image, title, description, image)
- [x] Generate a static default OG image (app/opengraph-image.tsx — MarketOS logo + gradient background)
- [ ] Test with Meta Sharing Debugger (manual)

## Phase C: Structured Data (Day 2)

- [x] Add JSON-LD to share page (@type: WebPage, name, description, publisher: MarketOS)
- [ ] Verify with Google Rich Results Test (manual)

## Phase D: robots.txt + sitemap (Day 2)

- [x] Create `src/app/robots.ts` — allow all crawlers, point to sitemap
- [x] Create `src/app/sitemap.ts` — static pages + recent active share slugs
- [ ] Test robots.txt and sitemap.xml are accessible (manual)

## Phase E: Landing Page (Day 3)

- [x] Enhance root app/page.tsx — show MarketingPage when unauthenticated, dashboard when authenticated
- [x] Hero: "The operating system for marketing teams"
- [x] Feature highlights (4 cards): AI Writing, Content Calendar, Auto-Publishing, Team Collaboration
- [x] CTA: "Start for free" → `/register`
- [x] Responsive: looks good on mobile
- [x] SSR: fast initial load

## Phase F: QA (Day 3)

- [ ] Walk through: share link → branded page → CTA → register (manual)
- [ ] Test Open Graph with Meta Debugger (manual)
- [ ] Test robots.txt and sitemap.xml are accessible (manual)
- [x] Run `tsc --noEmit` and fix errors (clean pass)
- [ ] Run QA checklist (manual)
