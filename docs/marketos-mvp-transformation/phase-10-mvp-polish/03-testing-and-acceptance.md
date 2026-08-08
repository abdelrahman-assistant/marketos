# Phase 10 — MVP Polish — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/units/states.test.ts`, `__tests__/units/onboarding.test.ts`, `__tests__/units/errors.test.ts`

```typescript
// states.test.ts — all screens must render four states
describe('UX State Renderers', () => {
  it('loading state renders before data', () => {
    const { getByTestId } = render(<TaskList data={undefined} isLoading={true} />)
    expect(getByTestId('loading-skeleton')).toBeInTheDocument()
  })
  it('empty state shows CTA', () => {
    const { getByText } = render(<TaskList data={[]} isLoading={false} />)
    expect(getByText('No tasks yet')).toBeInTheDocument()
    expect(getByText('Create your first task')).toBeInTheDocument()
  })
  it('error state shows retry, no stacktrace', () => {
    const { getByText, queryByText } = render(<TaskList error="boom" onRetry={vi.fn()} />)
    expect(getByText(/something went wrong/i)).toBeInTheDocument()
    expect(queryByText(/boom/)).not.toBeInTheDocument()
    expect(getByText('Retry')).toBeInTheDocument()
  })
  it('success toast fires on mutation', () => { /* ... */ })
})

// onboarding.test.ts
describe('Onboarding Flags', () => {
  it('new user gets tour, completed user skips', () => {
    expect(getOnboardingStatus('new-user')).toBe('show-tour')
    expect(getOnboardingStatus('done-user')).toBe('skip')
  })
  it('skip persists and re-run works', () => { /* ... */ })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/mvp-journey.test.ts`

- Admin registers → creates workspace → workspace appears in Selector.
- Admin invites Manager → Manager appears in Members with `role: 'manager'`.
- Manager invites Employee → employee accepts → default role `employee`.
- Employee receives a task assigned by Manager → appears in employee's dashboard data.
- Employee marks task `done` → manager's dashboard shows completed count increment.
- Error paths: invite to non-existent email → friendly error, no crash; task save failure → Retry visible.
- Notifications sanity: completing a task generates one notification only (no duplicates after reload).

---

## 3. E2E Tests

**File:** `e2e/mvp-full-journey.spec.ts` (Playwright). **Full script — the complete user journey:**

```typescript
import { test, expect } from '@playwright/test'

const adminEmail = 'admin@example.com'
const managerEmail = 'manager@example.com'
const employeeEmail = 'emp@example.com'
const workspaceName = 'Client Acme Co'

async function register(page, email) {
  await page.goto('/login')
  await page.click('text=Register')
  await page.fill('input[name="email"]', email)
  await page.fill('input[name="password"]', 'StrongPass!123')
  await page.click('button:has-text("Create account")')
  await expect(page).toHaveURL(/\/workspaces|\/workspace/)
}

test('full MVP journey: admin → manager → employee', async ({ page }) => {
  // 1. Register admin (as Admin)
  await register(page, adminEmail)

  // 2. Create workspace
  await page.click('text=Create Workspace')
  await page.fill('input[name="name"]', PASS_NAME)
  await page.click('button:has-text("Create")')
  await expect(page.locator(`text=${PASS_NAME}`)).toBeVisible()

  // 3. Enter workspace dashboard
  await page.click(`text=${PASS_NAME}`)
  await expect(page).toHaveURL(/\/workspace\/[^/]+\/dashboard/)

  // 4. Admin invites a Manager
  await page.goto(`/workspace/${id}/members`)
  await page.click('text=Invite Member')
  await page.fill('input[name="email"]', managerEmail)
  await page.selectOption('select[name="role"]', 'manager')
  await page.click('button:has-text("Send invite")')
  await expect(page.locator(`text=${managerEmail}`)).toBeVisible()

  // 5. Manager accepts invite, invites an Employee
  await register(page, managerEmail) // or accept-invite flow
  await page.goto(`/workspace/${id}/members`)
  await page.click('text=Invite Member')
  await page.fill('input[name="email"]', employeeEmail)
  await page.selectOption('select[name="role"]', 'employee')
  await page.click('button:has-text("Send invite")')
  await expect(page.locator(`text=${employeeEmail}`)).toBeVisible()

  // 6. Manager creates a Task and assigns it to Employee
  await page.goto(`/workspace/${id}/tasks`)
  await page.click('text=New Task')
  await page.fill('input[name="title"]', 'Draft the landing page')
  await page.selectOption('select[name="assignee"]', employeeEmail)
  await page.click('button:has-text("Save")')
  await expect(page.locator('text=Draft the landing page')).toBeVisible()

  // 7. Employee logs in, sees only assigned workspace + marks task done
  await register(page, employeeEmail) // or login
  await page.goto(`/workspace/${id}/tasks`)
  await expect(page.locator('text=Draft the landing page')).toBeVisible()
  await page.click('button:has-text("Mark done")')
  await expect(page.locator('text=Completed')).toBeVisible()

  // 8. Dashboard reflects completion
  await login(page, adminEmail)
  await page.goto(`/workspace/${id}/dashboard`)
  await expect(page.locator('text=1 completed task')).toBeVisible()
})
```

Plus:
- **Onboarding E2E:** `onboarding.spec.ts` — new user sees tour, completes 4 steps (create workspace → open dashboard → add team → assign task), skip works.
- **Performance smoke:** navigation to each workspace page with throttle asserts < 2s interactive (in CI, Lighthouse step).
- **Accessibility mock/axe:** `axe` run on dashboard, tasks, members pages ≥ 90.

---

## 4. Permission Tests (Matrix — final re-run of all 10 phases)

| Action | admin | manager | employee | unauthenticated |
|--------|-------|---------|----------|-----------------|
| Create Workspace | ✅ | ❌ | ❌ | ❌ (login) |
| Invite Manager | ✅ | ❌ | ❌ | ❌ |
| Invite Employee | ✅ | ✅ | ❌ | ❌ |
| Remove Employee | ✅ | ✅ | ❌ | ❌ |
| Change roles | ✅ | ❌ | ❌ | ❌ |
| View Members | ✅ | ✅ | ✅ (own row only) | ❌ |
| Create Task | ✅ | ✅ | ❌ | ❌ |
| Update any task | ✅ | ✅ | ❌ | ❌ |
| Update own assigned task | ✅ | ✅ | ✅ | ❌ |
| Access marketing modules (content/calendar/etc.) | ✅ | ✅ | role-scoped (assigned only) | ❌ |
| View analytics | ✅ | ✅ | ❌ | ❌ |
| Access another workspace | ❌ (owner isolation) | ❌ | ❌ | ❌ |

Verify: employees never see `invited_by`; unauth users always land at login.

---

## 5. Workspace Isolation Tests

- Employee of WS-1 hitting `/workspace/[ws-2]/dashboard` → redirect/403.
- `admin` of WS-1 calling `getWorkspaceMembers('ws-2')` → denied.
- Employee not listed in `workspace_members` for `ws-2` → 403, no data leak.
- RLS verified: cross-workspace queries return empty (not data).

---

## 6. Regression Tests

- Phase 01: register/login, selector counts, activate workspace.
- Phase 02: shell navigation, dashboard widgets render within the same latency budget.
- Phase 03: invite flows (manager↔employee), permission matrix again.
- Phase 04: task CRUD + assign + status.
- Phase 05: content create→edit→review.
- Phase 06: calendar creates events, month paging.
- Phase 07: SWOT/strategy.
- Phase 08: campaigns + media.
- Phase 09: analytics + export.
- All regression verifies: **all pages still < 2s**, states render, no old role/status strings left.

---

## 7. Acceptance Checklist — Final (Phase 10)

### Functional
- [ ] Every screen across the 9 modules shows loading/empty/error/success states.
- [ ] All error messages user-friendly + Retry where relevant.
- [ ] Performance: /workspace/[id]/dashboard and all module pages < 2s (reference profile).
- [ ] Onboarding tour completes the script in §4 of 02; skip persists; rerun for /settings.
- [ ] Consistent design: sidebars, buttons, tables, modals, toasts consistent.
- [ ] Notifications sanity: 1 event = 1 notification; no duplicates; clear+actionable.
- [ ] All 9 prior phases' features behave unchanged (regression clean).
- [ ] No publishing/scheduling exposures anywhere in MVP (deferred).

### Non-Functional
- [ ] ESLint + TypeScript (and bundler budget) pass.
- [ ] All test suites green on CI: unit, integration, E2E, permission, isolation, regression.
- [ ] WCAG 2.1 AA basics: keyboard nav, labels, contrast ≥ 4.6:1, focus visible — passed via axe + manual.
- [ ] Mobile: 320/375/768/1024 px passes, touch targets 44px, no clipping.
- [ ] Zero accessibility-vs.-design regressions in the new states.

### User Stories (from 01-phase-overview)
- [ ] New user onboarding: sign up → guided to first workspace → first task without help.
- [ ] All features work end-to-end, data + relationships correct.
- [ ] Polished experience: smooth interactions, helpful empty/error states.
- [ ] Manager: create/assign tasks, track progress, see feed of workspace.
- [ ] Team: SWOT, strategy, calendar, tasks, content, deadlines, insights all in MarketOS.

---

## 8. Exit Criteria — Gate to Production

- [ ] All of the above checklist passes (incl. the 10 phase acceptances reviewed by the review board).
- [ ] **Free plan value without publishing** — verified: the free-plan path shows full value; no publishing feature or dependency exists anywhere.
- [ ] Role isolation verified in isolation suite — no cross-workspace or cross-role leakage.
- [ ] Performance budget green (all workspace pages < 2s).
- [ ] Onboarding tested by a real new user (target: < 15 min, no help needed), recorded with screenshots.
- [ ] Docs updated to match shipped product (README, user guide, onboarding, API, components, deployment).

---

## 9. Test Execution Order

1. Static Analysis (lint + TypeScript)
2. Unit Tests
3. Integration Tests
4. Permission Tests
5. Workspace Isolation Tests
6. Regression Tests (phases 01–09)
7. Performance Budget Tests (page < 2s, CLS/INP, bundle)
8. Accessibility (axe) + manual keyboard/contrast pass
9. Mobile responsiveness manual pass at all widths
10. E2E Tests (full MVP journey + onboarding)
11. Final sign-off review board (all 10 phases returned pass)

CI must run 1–10 on every PR; step 11 is the gate to production.

---

## 10. Test Environment & Commands

```bash
npm run lint                     # static analysis
npx tsc --noEmit                 # typecheck
npm run test:unit
npm run test:integration
npm run test:permissions
npm run test:isolation
npm run test:regression
npm run test:performance         # Web Vitals + 2s budget
npm run test:axe                 # accessibility scan
npm run test:e2e                 # Playwright — full journey + onboarding
npx playwright show-report       # view E2E report
```

Environment: local Postgres + Supabase + seeded demo data (`seed:demo`), CI mirrors production build (`npm run build && npm run start`). All tests must be green on a `production` build (`NODE_ENV=production`).

---

## 11. Release Readiness Checklist

- [ ] CI green on the final tag; E2E journey passing on production build.
- [ ] No critical/high bugs open; medium bugs triaged with owner.
- [ ] Deploy plan validated (migrations idempotent; feature flag `NEXT_PUBLIC_ONBOARDING_TOUR` safe).
- [ ] Sign-off doc (`docs/marketos-mvp-transformation/signoff.md`) holds 10-phase acceptances + Gate-to-Production checklist for this phase.
- [ ] Rollback plan written (DB backup restore; flags off).
- [ ] Docs shipped match product (user guide + onboarding reflect post-polish flows).
- [ ] Support process defined (issue tracker / feedback channel).
- [ ] Go/no-go meeting held with review board — vote recorded.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*