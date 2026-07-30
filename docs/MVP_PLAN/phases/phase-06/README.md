# Phase 06 — Product Hardening

---

## Goal

Every page, component, and flow handles all states (loading, empty, error, edge cases) correctly. The product becomes demo-able to a stranger without embarrassment.

## Dependencies

Phases 01-05 (all features built).

## What We Are Building

No new features. This phase touches every existing component to add missing states and polish.

### Checklist Areas

| Area | What Must Work |
|---|---|
| Empty states | Every page/list/view explains WHY it's empty and WHAT to do next |
| Error states | Every API failure shows a human-readable message with a recovery action |
| Loading states | Every data fetch shows skeleton placeholders matching page layout |
| Autosave | "Saving..." / "Saved" feedback on every editable field |
| Toasts | Success, error, and info notifications for all mutations |
| Keyboard | Tab navigation, Enter to submit, Escape to close, arrow keys in lists |
| Mobile | All layouts reflow to 375px. No horizontal scroll. Touch targets >= 44px |
| Performance | LCP under 2 seconds. No render-blocking resources |
| Console | Zero console errors. Zero uncaught promise rejections |
| TypeScript | Zero TS errors (strict mode) |
| Permissions | Every query respects workspace isolation. RLS policies verified |
| Soft delete | Never permanently delete content. Set deleted_at |
| Edge cases | Empty workspace, 1000+ items, rapid clicking, network offline |
| Responsive sidebar | Sidebar collapses/hides on mobile |

## Acceptance Criteria

- [ ] All items in the detailed checklist (MVP_PLAN.md) pass
- [ ] Product is demo-able to a stranger without apologizing for broken states
- [ ] Zero console errors on every page
- [ ] Zero TypeScript errors
- [ ] Zero ESLint warnings
- [ ] Mobile layout passes at 375px on all pages

## Estimated Time

5 days.
