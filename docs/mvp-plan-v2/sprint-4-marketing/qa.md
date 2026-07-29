# Sprint 4 — QA Checklist

## Branded Share Page
- [ ] Share page shows workspace name
- [ ] Share page shows logo (if set) or initials
- [ ] Calendar renders correctly on share page
- [ ] SSR: content visible in page source
- [ ] "Powered by MarketOS" footer visible
- [ ] CTA: "Create your own marketing workspace" → `/register`
- [ ] CTA visually distinct but not aggressive
- [ ] Invalid slug: shows 404 or friendly message
- [ ] Responsive: looks good on mobile and desktop

## Open Graph / SEO
- [ ] `og:title` renders correctly
- [ ] `og:description` renders correctly
- [ ] `og:image` returns valid image (200x200 minimum, PNG or JPG)
- [ ] `og:url` is canonical share URL
- [ ] Twitter Card tags present (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`)
- [ ] Meta Sharing Debugger fetches all tags correctly (no errors, no warnings)
- [ ] Share link preview looks professional on Facebook, Twitter, WhatsApp

## Structured Data
- [ ] JSON-LD present on share page
- [ ] `@type` = WebPage or CreativeWork
- [ ] Google Rich Results Test passes (no errors)

## robots.txt + sitemap
- [ ] `/robots.txt` returns valid text (200, content-type text/plain)
- [ ] `/robots.txt` allows all crawlers on public pages
- [ ] `/sitemap.xml` returns valid XML
- [ ] Sitemap includes static pages (/, /register, /login)
- [ ] Sitemap includes recent share slugs

## Landing Page
- [ ] Hero section renders with tagline
- [ ] Feature cards visible (3-4 highlights)
- [ ] "Start for free" CTA → `/register`
- [ ] Responsive on mobile, tablet, desktop
- [ ] SSR: visible content in page source
- [ ] LCP < 2s

## TypeScript
- [ ] `tsc --noEmit` exits with code 0

## Performance
- [ ] Share page LCP < 2s (SSR)
- [ ] Landing page LCP < 2s
- [ ] OG image optimised (< 100KB)
