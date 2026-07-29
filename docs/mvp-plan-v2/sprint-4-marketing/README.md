# Sprint 4: Marketing & Landing

**Duration:** 3 days
**Original Phase:** Phase 14 (Acquisition Loop)
**Pillar:** Acquire

## Sprint Goal

Turn shared calendars into an acquisition channel. Add a landing page, SEO meta tags, and branded share pages so that every shared link drives signups.

## Why This Sprint Now

After publishing and payments work (Sprints 2-3), the product is valuable enough that people will share it. This sprint ensures every shared link is a marketing asset — branded, SEO-optimized, with a clear signup CTA.

## Scope

- Branded share page (workspace name, logo, calendar, CTA)
- Open Graph meta tags (og:title, og:description, og:image)
- Twitter Card tags
- Structured data (JSON-LD) for search engines
- `robots.txt` and `sitemap.xml`
- Signup CTA on share page → `/register`
- Basic landing page (or enhance existing)
- **Hardening included**: SSR performance, mobile responsive share page, fallback images

## Dependencies

- Phase 7 (Share) — shared link infrastructure exists

## Expected Result

1. Shared calendar shows workspace brand identity
2. Social preview (Facebook, Twitter, WhatsApp) shows professional card
3. Search engines can crawl and index public content
4. "Create your own marketing workspace" CTA drives signups
5. robots.txt and sitemap.xml are accessible

## Definition of Done

- [ ] Share page shows workspace name + logo
- [ ] Open Graph tags render correctly (test with Meta Sharing Debugger)
- [ ] Twitter Card tags present
- [ ] JSON-LD structured data on share page
- [ ] robots.txt returns valid content
- [ ] sitemap.xml lists public pages
- [ ] Signup CTA links to `/register` and works
- [ ] Share page SSR loads in < 2s
- [ ] Mobile responsive
- [ ] TypeScript compiles clean

## Risks

- **Open Graph caching** — Facebook caches OG data; use their debugger to force refresh
- **SEO for authenticated pages** — most pages are behind auth; only public share pages are indexable
