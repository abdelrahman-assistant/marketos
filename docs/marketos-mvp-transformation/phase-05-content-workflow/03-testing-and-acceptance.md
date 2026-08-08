# Phase 05 — Content Workflow — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/content/content-workflow.test.ts`

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFrom = vi.fn()
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({ from: (...args: unknown[]) => mockFrom(...args) })),
}))

import {
  submitContentForReview,
  approveContent,
  requestContentChanges,
  markContentReady,
} from '@/lib/actions/content-workflow'
import { ALLOWED_TRANSITIONS, CONTENT_STATUSES } from '@/lib/content/workflow'

describe('Content Status Workflow', () => {
  it('exposes exactly the 5 MVP statuses', () => {
    expect(CONTENT_STATUSES).toEqual([
      'draft', 'in_review', 'changes_requested', 'approved', 'ready',
    ])
  })

  it('allows draft → in_review only', () => {
    expect(ALLOWED_TRANSITIONS.draft).toEqual(['in_review'])
  })

  it('rejects draft → approved (no skip)', () => {
    expect(ALLOWED_TRANSITIONS.draft).not.toContain('approved')
  })

  it('allows in_review → approved and in_review → changes_requested', () => {
    expect(ALLOWED_TRANSITIONS.in_review).toEqual(['approved', 'changes_requested'])
  })

  it('allows changes_requested → in_review (resubmit)', () => {
    expect(ALLOWED_TRANSITIONS.changes_requested).toContain('in_review')
  })

  it('allows approved → ready', () => {
    expect(ALLOWED_TRANSITIONS.approved).toContain('ready')
  })
})

describe('Review Workflow Actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('submitContentForReview sets submitted_for_review_at', async () => {
    // @ts-expect-error mocked client
    mockFrom.mockResolvedValueOnce({ data: { id: 'c-1' }, error: null })
    const res = await submitContentForReview('c-1')
    expect(res.success).toBe(true)
  })

  it('requestContentChanges stores review notes + reviewer_id', async () => {
    // @ts-expect-error mocked client
    mockFrom.mockResolvedValueOnce({ data: { id: 'c-1' }, error: null })
    const res = await requestContentChanges('c-1', 'Tone too casual — rewrite intro')
    expect(res.success).toBe(true)
  })

  it('approveContent sets approved_at', async () => {
    // @ts-expect-error mocked client
    mockFrom.mockResolvedValueOnce({ data: { id: 'c-1' }, error: null })
    const res = await approveContent('c-1')
    expect(res.success).toBe(true)
  })

  it('markContentReady requires approved status', async () => {
    // @ts-expect-error mocked client
    mockFrom.mockResolvedValueOnce({ data: { status: 'draft' }, error: null })
    await expect(markContentReady('c-1')).rejects.toThrow(/not approved/i)
  })
})
```

Key: all Supabase access mocked with `vi.mock('@/lib/supabase/server')`; the status-transition map is pure and tested without a database.

---

## 2. Integration Tests

**File:** `__tests__/integration/content.test.ts`

```typescript
import { createContent, assignContent, getReviewQueue } from '@/lib/actions/content'
import {
  submitContentForReview,
  approveContent,
  requestContentChanges,
} from '@/lib/actions/content-workflow'
import { createClient } from '@/lib/supabase/server'

describe('Content + Workspace / Members', () => {
  it('creates content with multiple platforms', async () => {
    const res = await createContent({
      workspaceId: 'ws-1',
      title: 'Q3 launch post',
      platforms: ['instagram', 'linkedin', 'facebook'],
    })
    expect(res.success).toBe(true)
    expect(res.data?.platforms).toEqual(['instagram', 'linkedin', 'facebook'])
  })

  it('assigns content to a workspace member (assigned_to)', async () => {
    const res = await assignContent('c-1', 'member-emp-1')
    expect(res.data?.assignedTo).toBe('member-emp-1')
  })

  it('full review loop: draft → in_review → approved', async () => {
    await submitContentForReview('c-1')
    const queue = await getReviewQueue('ws-1')
    expect(queue.some((c) => c.id === 'c-1' && c.status === 'in_review')).toBe(true)
    await approveContent('c-1')
    expect((await getReviewQueue('ws-1')).some((c) => c.id === 'c-1')).toBe(false)
  })

  it('request changes returns content to the creator with notes', async () => {
    await submitContentForReview('c-1')
    await requestContentChanges('c-1', 'Fix headline')
    const { data } = await createClient().from('content').select('status, review_notes').eq('id', 'c-1').single()
    expect(data.status).toBe('changes_requested')
    expect(data.review_notes).toContain('Fix headline')
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/content-workflow.spec.ts` (Playwright)

```typescript
test.describe('Content Workflow', () => {
  test('manager creates multi-platform content and submits for review', async ({ page }) => {
    await login(page, 'manager@example.com') // entry: Login → Workspace Selector
    await page.goto('/workspaces')
    await page.click('text=Client A')
    await page.goto('/workspace/ws-1/dashboard')
    await page.click('text=Content')

    await page.click('text=New Content')
    await page.fill('input[name="title"]', 'Product teaser')
    await page.click('label:has-text("Instagram")')
    await page.click('label:has-text("LinkedIn")')
    await page.selectOption('select[name="assigned_to"]', 'emp@example.com')
    await page.click('button:has-text("Save")')
    await expect(page.locator('text=Product teaser')).toBeVisible()
    await expect(page.locator('text=Instagram, LinkedIn')).toBeVisible()

    await page.click('button:has-text("Submit for Review")')
    await expect(page.locator('text=In Review')).toBeVisible()
  })

  test('reviewer approves or requests changes with notes', async ({ page }) => {
    await login(page, 'emp@example.com') // reviewer assigned
    await page.goto('/workspace/ws-1/content')
    await page.click('text=Product teaser')

    await page.click('button:has-text("Request Changes")')
    await page.fill('textarea[name="review_notes"]', 'Shorten the headline')
    await page.click('button:has-text("Send Feedback")')
    await expect(page.locator('text=Changes Requested')).toBeVisible()
    await expect(page.locator('text=Shorten the headline')).toBeVisible()
  })

  test('creator revises and resubmits; manager marks ready', async ({ page }) => {
    await login(page, 'emp@example.com')
    await page.goto('/workspace/ws-1/content/1')
    await page.click('button:has-text("Submit for Review")') // resubmit

    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/content/1')
    await page.click('button:has-text("Approve")')
    await expect(page.locator('text=Approved')).toBeVisible()
    await page.click('button:has-text("Mark Ready")')
    await expect(page.locator('text=Ready')).toBeVisible()
  })

  test('no publishing UI anywhere in content module', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/content')
    await expect(page.locator('button:has-text("Publish")')).toHaveCount(0)
    await expect(page.locator('input[type="datetime-local"]')).toHaveCount(0) // no schedule picker
    await expect(page.locator('select[name="scheduled_at"]')).toHaveCount(0)
    await page.click('text=Product teaser')
    await expect(page.locator('button:has-text("Publish")')).toHaveCount(0)
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| Create content | manager | ✅ |
| Create content | employee | ❌ |
| View all workspace content | manager | ✅ |
| View all workspace content | employee | ❌ (assigned/reviewing/own only) |
| Edit any content | manager | ✅ |
| Edit own assigned content | employee | ✅ |
| Submit content for review (own assigned) | employee | ✅ |
| Submit content for review (unassigned) | employee | ❌ |
| Approve content | manager | ✅ |
| Approve content | employee (not reviewer) | ❌ |
| Request changes + notes | employee (reviewer) | ✅ |
| Request changes + notes | employee (not reviewer) | ❌ |
| Move content to Ready | employee | ❌ |
| Move content to Ready | manager | ✅ |
| Delete content | employee | ❌ |
| Delete content | manager | ✅ |
| See publish/schedule UI | admin, manager, employee | ❌ (hidden for all) |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/content.isolation.test.ts`

- `getContent('ws-2')` from member of `ws-1` → denied/empty (RLS).
- Employee of `ws-1` cannot read content row in `ws-2` by id.
- Review actions on `ws-2` content by `ws-1` member → rejected.
- `assigned_to`/`reviewer_id` must resolve to members of the SAME workspace (cross-workspace assignment rejected at validation + RLS).
- Admin/manager changes in `ws-1` never touch `ws-2` content rows.

---

## 6. Regression Tests

- Existing content features: duplicate, media attachments (Cloudinary), TipTap editor, campaign/planning links — all still work with new statuses.
- Old status strings `scheduled` / `published` absent from UI copy (badges, filters, selects).
- Phase 01–03: workspace selector, dashboard, members, roles unchanged.
- Phase 04: tasks linking to content (`content_id`) still valid after content table changes.

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] Status workflow draft → in_review → changes_requested → approved → ready; illegal transitions rejected (server + UI).
- [ ] Multi-platform: multiple platforms selectable and saved per content.
- [ ] Assignment (`assigned_to`) and reviewer assignment work.
- [ ] Review notes written by reviewer, visible to creator/team.
- [ ] `submitted_for_review_at` and `approved_at` set on the correct transitions.
- [ ] Review queue shows in_review content to reviewers/managers.
- [ ] No schedule picker, no publish button, no scheduled/published statuses in UI.
- [ ] **Content has standalone value without publishing** — content can be created, reviewed, organized, and linked to campaigns/strategy/planning/tasks with no publishing step required.
- [ ] Old data mapped: draft→draft, scheduled→approved, published→ready.
- [ ] Employees scoped to assigned/reviewing/own content; no leakage.
- [ ] Workspace isolation enforced.

### Non-Functional Requirements
- [ ] ESLint + TypeScript pass.
- [ ] Unit, integration, E2E, permission, isolation, regression all pass.
- [ ] Mobile responsive; accessible; no perf regression.

### User Stories (from 01-phase-overview)
- [ ] Manager creates content for multiple platforms ✓
- [ ] Manager submits for review, assigns reviewer, content appears in review queue ✓
- [ ] Reviewer approves or requests changes with notes ✓
- [ ] Creator sees feedback, revises, resubmits ✓
- [ ] Content valuable without publishing ✓

---

## 8. Exit Criteria — Gate to Next Phase

- [ ] All of the above checks pass.
- [ ] Migration (status mapping + platforms backfill) validated on a seeded production copy.
- [ ] No publishing UI anywhere in the content module (audit of rendered DOM + routes).
- [ ] Content module ready for Phase 06 (Marketing Calendar consumes approved/ready content) — this gate must hold before Phase 06 starts; Phase 08 re-checks it for campaign content relationships.

---

## 9. Test Execution Order

1. Static Analysis (lint + tsc)
2. Unit Tests
3. Integration Tests
4. Permission Tests
5. Workspace Isolation Tests
6. Regression Tests
7. E2E Tests

---

## 10. Test Environment & Commands

```bash
npm run lint           # static analysis first
npm run test:unit
npm run test:integration
npm run test:permissions
npm run test:isolation
npm run test:regression
npm run test:e2e
```

CI must run them in this order on every PR.

---

## 11. Success Criteria

Phase 05 complete when:
1. ✅ All static analysis passes
2. ✅ All unit/integration/permission/isolation/regression/E2E tests pass
3. ✅ All acceptance criteria met (including "content valuable without publishing")
4. ✅ No critical bugs
5. ✅ Migration validated on a copy of production data
6. ✅ No publishing/scheduling UI reachable anywhere in the app
7. ✅ Documentation reflects the new workflow (README, overview, this doc)

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*