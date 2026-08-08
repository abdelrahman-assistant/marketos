# Phase 10 — MVP Polish — Implementation Plan

---

## Overview

This is the **final phase** of the MarketOS MVP. It does **not** add new product features. It polishes everything built in Phases 01-09 — UX states, error handling, performance, accessibility, mobile responsiveness, onboarding, design consistency, notifications sanity — and runs the final comprehensive QA that signs the MVP off for production.

**Guiding rules for this phase:**
- Roles are `admin`, `manager`, `employee` only, enforced through `src/lib/permissions.ts`.
- Canonical login flow: **Login → Workspace Selector → `/workspace/[id]/dashboard`**.
- Publishing/scheduling is **NEVER** part of the MVP. It is **DEFERRED (post-MVP)**. The exit criterion explicitly states the MVP is complete **without** publishing.
- No new tables, no schema changes. Only data cleanup of stale values.

---

## 1. UX States Audit Checklist

Every screen in every module must implement the four states. This is the master checklist applied module-by-module across all 9 prior phases.

### State Requirements (per screen)
- [ ] **Loading state** — skeleton or spinner shown immediately; never a blank screen.
- [ ] **Empty state** — helpful copy + clear call-to-action (e.g. "No tasks yet → Create your first task").
- [ ] **Error state** — user-friendly message; where appropriate a **Retry** button; server errors never leak raw stack traces.
- [ ] **Success state** — visible confirmation after mutations (toast/banner).
- [ ] No flash of empty-then-loaded ("flicker") — loading state must precede data render.
- [ ] No layout shift when state changes (reserve space for skeletons/cards).

### Per-Module Audit Table

| Module (Phase) | Screens to Audit | Notes |
|----------------|------------------|-------|
| Workspace Entry (01) | Login, register, Workspace Selector, create-workspace flow | Selector empty state: "No workspaces yet — create one" |
| Workspace Shell + Dashboard (02) | Shell layout, `/workspace/[id]/dashboard`, nav | Dashboard empty widgets state |
| Team Roles + Members (03) | Members list, Invite modal, role badges | Empty team state: "Invite your first teammate" |
| Task Management (04) | Task list, task board, task detail | Empty: "No tasks assigned"; error: save failures with Retry |
| Content Workflow (05) | Content list, editor, review flow | Autosave errors must be non-blocking + retry |
| Marketing Calendar (06) | Calendar view, event modal | Calendar never blank; loading skeleton on month switch |
| Strategy + Planning (07) | SWOT, strategy, plans | Empty SWOT cells: helpful placeholder |
| Campaigns + Media (08) | Campaign list, media library, uploads | Upload progress + failure states |
| Analytics + Reports (09) | Analytics dashboards, report exports | No-data state: "Not enough data yet"; export error toast |

### Cross-Cutting Interaction Review
- [ ] All buttons show loading/spinner state while requests are in flight (no double-submit).
- [ ] All disabled states explain why (tooltip or helper text).
- [ ] All destructive actions show confirm dialog.
- [ ] Error messages follow one pattern: **What happened → What user can do**.
- [ ] Notifications (toasts/in-app banners) are consistent across all modules (same component, placement, timeout); notification sound or badge, if present, is "sanity-checked" (no spam, no missing).

---

## 2. Error Handling Plan

- Central `ErrorBoundary` wrapping each workspace page — fallback component with "Go back to dashboard" and "Retry".
- Logged-in failures return a generic message; detailed errors logged server-side only (never rendered).
- All Server Actions return `{ success, data?, error }` shapes — consistent across modules.
- Retries: network failures on list loads get an automatic single retry; mutations get a manual Retry button.
- Validation: form errors inline (field-level), matching server-side validation rules.

---

## 3. Performance Budget

**Target: all workspace pages render `under 2 seconds` (interactive) on the reference device.** Measured via Web Vitals (LCP, CLS, INP) and manual throttle checks.

| Metric | Budget | Enforcement |
|--------|--------|-------------|
| Page load (interactive) — `/workspace/[id]/dashboard` and all module pages | `< 2.0s` on reference profile (4x CPU throttle, Fast 3G) | Lighthouse + manual pass |
| LCP (largest contentful paint) | `< 2.5s` | Lighthouse CI |
| CLS (layout shift) | `< 0.1` | Lighthouse CI |
| INP (interaction to next paint) | `< 200ms` | Lighthouse CI |
| JS bundle (initial route, gzip) | `<= 190KB` | `next build` output / bundle analyzer |
| API/data latency (p95) | `< 300ms` per page data query | server logs |
| Image weight per page | `<= 200KB`, all images responsive/lazy | audit |

### Techniques Already in Place (verified this phase)
- [ ] Route-level and component-level lazy loading for above-the-fold only.
- [ ] `next/image` with explicit sizes; no layout shift from images.
- [ ] Mirrored caching for hot dashboard queries (React `cache()`/stable data fetch).
- [ ] No unnecessary re-renders; memoized list items.
- [ ] SQL queries verified: no N+1 in members/tasks/calendar queries.

---

## 4. Onboarding — First-15-Minute Tour

Goal: a brand-new user completes a real workflow without docs in the first 15 minutes.

### Tour Script (standard and guided)
1. **Register / Login** → redirect to Workspace Selector (already exists).
2. **Create Workspace** (admin) — onboarding spotlight on "Create Workspace" button.
3. **Open Dashboard** — enters `/workspace/[id]/dashboard`; a first-run banner explains the three areas: Team, Tasks, Calendar.
4. **Add Team** — navigate to Members (Tour Step), invite a teammate or view role badges; a placeholder "Add your first manager/employee" CTA if empty.
5. **Assign a Task** — create one task, assign a teammate.
6. **Wrap-up** — success toast "You're all set"; tour may be dismissed anytime; progress persists ("Skip" stores a `onboarding:done` flag, re-runnable from `/settings`).

### Implementation Files
- `src/components/onboarding/OnboardingTour.tsx` — step-by-step spotlight tour (keyboard accessible, focus-trapped, `aria-label` per step).
- `src/components/onboarding/OnboardingHints.tsx` — in-place tooltips on key CTAs (only when onboarding not completed).
- `src/components/onboarding/EmptyStateGuide.tsx` — empty states render a guided first action (reuses same feature; no new feature).
- `src/lib/onboarding.ts` — datastore of the `onboarding_done` flag + step progress.

### Acceptance for onboarding
- [ ] User can complete Tour without mouse-only (keyboard).
- [ ] Skip works; tour re-runnable from settings.
- [ ] No tour-blocking overlays on small screens; consistent with breakpoint.

---

## 5. Accessibility Checklist — WCAG 2.1 AA (Basics)

- [ ] **Keyboard**: every interactive element is reachable, focus order matches visual order.
- [ ] Visible focus indicator on all focusable elements (`:focus-visible`, no removal without replacement).
- [ ] Labels: all inputs have `<label>` or `aria-label`; select/switch inputs labeled.
- [ ] Semantic HTML: proper landmarks (header/nav/main), headings hierarchy no skips.
- [ ] Color contrast: text ≥ 4.6:1 (WCAG AA) against backgrounds; component states differentiated by more than color (icon + text + shape).
- [ ] ARIA: dialogs have `role="dialog"`, `aria-labelledby`, `aria-modal`, focus trap; toasts are announced (`aria-live="polite"`); table headers `scope`.
- [ ] Screen reader pass: main user journeys flow (login → selector → dashboard → team → task) on VoiceOver/NVDA.
- [ ] Reduced motion: `prefers-reduced-motion` honored (no jarring animations).
- [ ] Touch targets ≥ 44x44px on mobile; form errors announced + linked.
- Working checklist in CI: `npm run test:axe` on build output (Lighthouse accessibility ≥ 90).

---

## 6. Mobile Responsiveness

- All pages tested at 320px, 375px, 768px, 1024px and desktop widths; sidebar collapses under a drawer toggle already present.
- Tables → stacked cards on mobile (or horizontal scroll with sticky first column only if essential).
- Modals are full-screen at `/mobile` with the same logic, no content clipped or cut.
- Touch: no double-tap-zoom on inputs; date pickers usable on touch.
- Mobile perf passes the budgets above (hardware throttle test).

---

## 7. Final Database Integrity Fixes (data cleanup, no schema change)

The MVP touched several schemas across phases; a **one-time migration + verification** cleans up data values.

```sql
-- 1. Normalize any stale workspace_members roles (earlier sprint states).
UPDATE public.workspace_members SET role = 'manager' WHERE role = 'editor';
UPDATE public.workspace_members SET role = 'employee' WHERE role = 'viewer';
UPDATE public.workspace_members SET role = 'admin' WHERE role = 'owner';
-- (idempotent — only rows still containing the old values)

-- 2. Drop any lingering status strings from prototype data (sample content stored
--    with 'draft' status only; no other values introduced by earlier sprints).
UPDATE public.content_items SET status = 'draft'
  WHERE status NOT IN ('draft', 'in_review', 'approved', 'scheduled', 'published');
-- Note: 'scheduled'/'published' rows must NOT exist in MVP (publishing deferred),
--       if found from legacy seed data they are reset to 'draft'.

-- 3. Remove orphaned membership rows (workspace deleted).
DELETE FROM public.workspace_members wm
  WHERE NOT EXISTS (SELECT 1 FROM public.workspaces w WHERE w.id = wm.workspace_id);

-- 4. Count + verify: run sanity SELECTs, print report, fail migration if orphans found.
```

**Note:** publishing/scheduling fields (`published_at`, `scheduled_for`, status `published`) remain **deferred** — the migration above only guarantees the *value* set is clean, it does not enable any new behavior.

---

## 8. File Changes (affects)

| File | Change | Reason |
|------|--------|--------|
| `src/components/onboarding/OnboardingTour.tsx` | NEW | Guided tour |
| `src/components/onboarding/OnboardingHints.tsx` | NEW | Helpful hints |
| `src/components/onboarding/EmptyStateGuide.tsx` | NEW | Empty-state CTA |
| `src/lib/onboarding.ts` | NEW | Flag storage |
| `src/components/ErrorBoundary.tsx` | MODIFY/NEW | Route-level error fallback with retry |
| `src/components/ui/Skeleton*, EmptyState, ErrorState components` | MODIFY | Standardize states |
| `src/components/Toaster.tsx` | MODIFY | Consistent notification pattern |
| `src/lib/actions/*` | MODIFY | Consistent `{success,data,error}` shape |
| All screens | MODIFY | Add/verify states — no new features |

### Files To Create
| File | Description |
|------|-------------|
| `docs/user-guide.md` | How customers use MarketOS |
| `docs/onboarding.md` | First-time experience guide |
| `docs/api-reference.md` | All API actions documented |
| `docs/components.md` | Component reference — this phase |
| `docs/deployment.md` | Deploy guide |

---

## 9. Documentation Updates

- README: final screenshots, feature list reflecting all 10 phases, free-plan value statement, and role model admin/manager/employee.
- User guide: covers each module end-to-end journey (create dashboard → team → task → content → calendar → strategy → campaign → analytics).
- Onboarding guide: mirrors §4 tour.
- API reference: Server Actions + permission matrix.
- Components: documented with props + states.
- Deployment: environment variables, database migrations, CI-to-prod.

---

## 10. MVP Complete Sign-Off Process

Formal "MVP Complete Sign-Off" requires the review board to walk **all 10 phases' acceptance criteria**, verified on a **production-like environment**.

**Review board**: product owner, tech lead, QA lead, and design lead. (MVP phase reviews.)

| Step | Reviewer | Action |
|------|----------|--------|
| 1 | QA Lead | Run Phase 10 full test suite; export pass report. |
| 2 | Tech Lead | Review each of the 10 phases' `03-testing-and-acceptance.md` exit criteria; verify each is checked and evidence attached. |
| 3 | Product Owner | Demo all 5 user stories (onboarding new user, manager workflow, team workflow, employee workflow, end-to-end client management). |
| 4 | Design Lead | Visual/UX walkthrough every page — consistency, states, mobile, accessibility spot checks. |
| 5 | All | Vote on "MVP Complete" — a single issue blocks; all must be unanimous for **Gate to Production** (below). |

Output after a passed review — sign-off document stored in `docs/marketos-mvp-transformation/signoff.md`, including:
- The pass timestamp, reviewers, critical/test findings closed.
- Checklist of the 10 phase acceptances + doubling down: **the free plan demonstrates value without publishing** (publishing defers).

---

## 11. Exit Criteria — Gate to Production

**The MVP ships when ALL of these are true:**

- [ ] **All 10 phases' acceptance criteria pass** (approval of review board in §10). Includes phases 01-09 plus this phase's final QA.
- [ ] **Free plan requires no publishing** — product is complete and complete value without any publishing/scheduling; no publishing dependency anywhere in the free plan path (explicitly deferred).
- [ ] **Role isolation verified** — `admin`/`manager`/`employee` permission matrix proven in test pass with no cross-workspace access and no privilege escalation.
- [ ] **Performance budget met** — all workspace pages < 2s interactive on reference profile; CLS/INP budgets pass.
- [ ] **Onboarding tested** — first-time-user runs the full tour and completes create-workspace → team → task flow (as §4).
- [ ] **Docs updated** — README, user guide, onboarding, API reference, component, deployment docs match the shipped product.
- [ ] **No critical bugs open**; static analysis green; all test suites (unit, integration, E2E, permission, isolation, regression) pass on CI.
- [ ] **Accessibility spot check passes** (WCAG 2.1 AA basics) and mobile pass at target widths.

**Post-production** (NOT MVP blockers): publishing/scheduling, premium features, further mobile native, etc. — deferred.

---

## 12. Migration / Compatibility

- Old data remains; no drop columns; cleanup scripts are idempotent (repeat runs no-ops).
- Rollback plan: revert any data-update migration via backup restore; no schema flag changes needed.
- Feature flag for the tour and hints (safe disable): `NEXT_PUBLIC_ONBOARDING_TOUR=true`.

---

## 13. Testing Plan (summary — full in `03-testing-and-acceptance.md`)

- Unit — states/error utils, onboarding flag, permission helpers re-verify.
- Integration — full user journey flows (admin→invite→task→done).
- E2E — scripted in `03` covering the full MVP journey.
- Permission — full matrix (roles/actions) re-run.
- Isolation — definitive cross-workspace check.
- Regression — the 9 prior phases' critical flows (dashboard, tasks, content, calendar, etc.).
- Performance — budget checks.
- Accessibility — axe + manual keyboard pass.
- Mobile — all breakpoints.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*