# Sprint 6: Final Polish

**Duration:** 3 days
**Original Phase:** Phase 6 (Product Hardening)
**Pillar:** Retain

## Sprint Goal

Catch every remaining rough edge across the entire platform. By this point, every sprint has hardened its own pages — this sprint ensures consistency and fills any gaps.

## Why This Sprint Now

All features exist (Sprints 1-5). Now we do one systematic pass to ensure the product feels production-quality everywhere. This is the sprint that separates "built a prototype" from "launched a product."

## Scope

- Systematically walk through every page across the entire app
- Fix missing empty/loading/error states
- Mobile responsive verification on all pages
- Keyboard navigation audit
- Accessibility audit (color contrast, focus rings, reduced motion)
- Performance audit (Lighthouse)
- Console error audit (zero tolerance)
- TypeScript strict mode (zero errors)
- Soft delete verification on all entities
- Permissions/RLS verification
- Consistency pass (toast patterns, button styles, spacing, typography)

## Dependencies

- All Sprints 1-5 complete (all features exist)

## Expected Result

A stranger can open any page in MarketOS and:
1. See meaningful loading states (skeleton, not spinner)
2. See helpful empty states with clear next actions
3. Never see a raw error message — always human-readable with recovery
4. Navigate with keyboard
5. Use the product on mobile without horizontal scroll
6. Never see console errors or unhandled rejections

## Definition of Done

- [ ] Every page has been walked through manually for all states
- [ ] All 23 quality gates pass (see Docs/quality-gates.md)
- [ ] Zero TypeScript errors (`tsc --noEmit`)
- [ ] Zero console errors in Chromium DevTools on every page
- [ ] Lighthouse: Performance ≥ 80, Accessibility ≥ 90 on all pages
- [ ] Mobile: all layouts reflow on 375px width, no horizontal scroll
- [ ] Keyboard: Tab/Enter/Escape/Escape works on all interactive pages
- [ ] Soft delete verified on all entities
- [ ] Toast notifications appear consistently on all mutations

## Risks

- Scope creep — resist the urge to add features. This is polish only.
