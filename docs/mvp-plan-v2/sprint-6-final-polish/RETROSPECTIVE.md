# Sprint Retrospective

---

## What went well

- Automated audit (tsc, @ts-ignore scan, \`'use client'\` check, soft delete verification, color tokens, toast consistency) caught zero issues — the codebase was already clean
- Focus-visible ring and prefers-reduced-motion were the only globals.css gaps; fixed in minutes
- Custom 404 page created and working
- All client components already had proper \`'use client'\` directives — zero missing
- Dashboard layout, skeletons, error boundaries, loading states all present across every page type (auth, dashboard, owner, public)
- Drawer Escape handler, Button focus ring, Input focus ring all verified in place

## Problems

- Manual QA items (mobile walkthrough, keyboard navigation, Lighthouse audit, DevTools console scan) require human interaction at a physical device — cannot be automated
- Some pages lack explicit \`generateMetadata\` (title/description) — root layout template shows " | MarketOS" which is acceptable for MVP but suboptimal for SEO

## Bugs Found

- (none — automated audit found zero regressions)

## Lessons Learned

- Building hardening into every sprint from the start (as per the Hardening Policy) pays off — there were almost no gaps to fix in the final polish sprint
- Most QA items that remain are inherently manual (mobile touch, Lighthouse, keyboard tab order) and should be done by the developer before launch
- The \`'use client'\` check via \`find+grep\` works but needs correct shell escaping for paths with spaces

## Improvements for Next Sprint

- Add a pre-launch manual QA checklist that includes: mobile 375px walkthrough, full keyboard nav, Lighthouse performance audit, DevTools console on every page, dark mode visual scan
- Consider adding page title metadata as a separate audit pass for each page component
