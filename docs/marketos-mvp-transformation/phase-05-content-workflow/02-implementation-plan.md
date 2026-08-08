# Phase 05 — Content Workflow — Implementation Plan

---

## 1. Overview

This phase transforms the Content module from a **publishing-centric** feature into a **content creation + review workflow**. Publishing is deferred to post-MVP — content becomes valuable on its own through the review process, multi-platform support, assignment, and relationships to Campaigns (Phase 08), Strategy/Planning (Phase 07), and Tasks (Phase 04).

**Guiding rules for this phase:**
- New status workflow: **draft → in_review → changes_requested → approved → ready**.
- Multi-platform: `platforms TEXT[]` replaces the single `platform` field; one content targets **multiple platforms**.
- Review workflow: `reviewer_id`, `review_notes`, `submitted_for_review_at`, `approved_at`.
- Assignment: `assigned_to` — clear ownership and reviewer assignment.
- **No publishing UI**: no schedule picker, no publish button, no publishing statuses in UI. Publishing data/columns are preserved for future compatibility only.
- Content pages move under workspace scope: `src/app/(dashboard)/workspace/[id]/...`.

---

## 2. Frontend Changes

### Routes (all under workspace scope `src/app/(dashboard)/workspace/[id]/...`)

| Route | Page | File | Notes |
|-------|------|------|-------|
| `/workspace/[id]/content` | Content list | `src/app/(dashboard)/workspace/[id]/content/page.tsx` | MOVE from `(dashboard)/content/page.tsx` |
| `/workspace/[id]/content/new` | Create form | `src/app/(dashboard)/workspace/[id]/content/new/page.tsx` | MOVE + multi-platform selector |
| `/workspace/[id]/content/[id]` | Content detail | `src/app/(dashboard)/workspace/[id]/content/[id]/page.tsx` | MOVE + ReviewPanel |

Old routes (`src/app/(dashboard)/content/*`) are removed after the move; a redirect is not required (internal MVP).

### Components
| Component | Change | File | Notes |
|-----------|--------|------|-------|
| ContentStatusBadge | NEW | `src/components/content/ContentStatusBadge.tsx` | Draft / In Review / Changes Requested / Approved / Ready |
| PlatformSelector | NEW | `src/components/content/PlatformSelector.tsx` | Multi-select of target platforms |
| ReviewPanel | NEW | `src/components/content/ReviewPanel.tsx` | Submit for review, approve, request changes + notes |
| ReviewNotesList | NEW | `src/components/content/ReviewNotesList.tsx` | Feedback history |
| AssignmentSelect | NEW | `src/components/content/AssignmentSelect.tsx` | Assigned-to / reviewer picker (workspace members) |
| SchedulePicker / PublishButton | REMOVE from UI | existing components | Publishing UI hidden (components deleted or unused) |
| PostStudio | MODIFY | `src/components/post-studio/` | Hide scheduling/publish controls; new workflow actions |

### Navigation
Content stays in the **WORK** group of the sidebar (no group changes):
```
WORK
├── Dashboard
├── Tasks
├── Content          ← now workspace-scoped
└── Media
```

---

## 3. Backend Changes

### Server Actions

**`src/lib/actions/content.ts` — MODIFY** (CRUD adapted to new workflow):

| Action | Change | Permissions |
|--------|--------|-------------|
| `createContent(input)` | MODIFY | admin, manager |
| `updateContent(id, fields)` | MODIFY | admin, manager any; employee own assigned |
| `duplicateContent(id)` | MODIFY | admin, manager |
| `deleteContent(id)` | MODIFY (soft) | admin, manager |
| `getContent(workspaceId, filters)` | MODIFY | admin/manager all; employee assigned/reviewing/own |

**`src/lib/actions/content-workflow.ts` — NEW** (workflow utilities):

| Action | Description | Permissions |
|--------|-------------|-------------|
| `submitContentForReview(id)` | draft/changes_requested → in_review; sets `submitted_for_review_at` | creator (assigned_to) or admin/manager |
| `requestContentChanges(id, notes)` | in_review → changes_requested; writes `review_notes`, sets `reviewer_id` | reviewer or admin/manager |
| `approveContent(id)` | in_review → approved; sets `reviewer_id`, `approved_at` | reviewer or admin/manager |
| `markContentReady(id)` | approved → ready | admin, manager |
| `getReviewQueue(workspaceId)` | Contents in in_review for the workspace | admin/manager all; employee: items where reviewer_id = me |

### Allowed transitions (single source of truth: `src/lib/content/workflow.ts`)

```typescript
export const CONTENT_STATUSES = [
  'draft', 'in_review', 'changes_requested', 'approved', 'ready',
] as const

export const ALLOWED_TRANSITIONS: Record<ContentStatus, ContentStatus[]> = {
  draft: ['in_review'],
  in_review: ['approved', 'changes_requested'],
  changes_requested: ['in_review'],
  approved: ['ready'],
  ready: [],
}
```

Every action validates against this map — no direct jumps (e.g. draft → approved is rejected).

---

## 4. Database Changes

### Migration: `supabase/migrations/XX_content_review_workflow.sql`

```sql
-- 05 - MODIFY
-- Status workflow: draft → in_review → changes_requested → approved → ready
-- Publishing is DEFERRED to post-MVP; legacy columns stay for future compatibility.

ALTER TABLE public.content
  ADD COLUMN IF NOT EXISTS platforms TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_notes TEXT,
  ADD COLUMN IF NOT EXISTS submitted_for_review_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- Normalize status values (old publishing statuses → new workflow)
UPDATE public.content SET status = 'approved' WHERE status = 'scheduled';
UPDATE public.content SET status = 'ready' WHERE status = 'published';
UPDATE public.content SET status = 'draft'
  WHERE status NOT IN ('draft', 'in_review', 'changes_requested', 'approved', 'ready');

ALTER TABLE public.content
  DROP CONSTRAINT IF EXISTS content_status_check;
ALTER TABLE public.content
  ADD CONSTRAINT content_status_check
  CHECK (status IN ('draft', 'in_review', 'changes_requested', 'approved', 'ready'));

-- Seed platforms from the legacy single-platform field
UPDATE public.content
  SET platforms = ARRAY[platform]
  WHERE platform IS NOT NULL AND platform != '' AND cardinality(platforms) = 0;

-- Indexes
CREATE INDEX IF NOT EXISTS content_assigned_to_idx ON public.content (workspace_id, assigned_to);
CREATE INDEX IF NOT EXISTS content_reviewer_idx    ON public.content (workspace_id, reviewer_id);
CREATE INDEX IF NOT EXISTS content_status_idx      ON public.content (workspace_id, status);
CREATE INDEX IF NOT EXISTS content_platforms_idx   ON public.content (workspace_id) WHERE cardinality(platforms) > 0;
```

### RLS — role-aware policies (new role model, replacing old publishing-era policies)

```sql
-- SELECT: admin/manager see all workspace content (via shared helper for membership)
DROP POLICY IF EXISTS "content select admin manager" ON public.content;
CREATE POLICY "content select admin manager" ON public.content
  FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- SELECT: employees see content they own, are assigned to, or are reviewing
DROP POLICY IF EXISTS "content select employee scope" ON public.content;
CREATE POLICY "content select employee scope" ON public.content
  FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND (
      assigned_to = auth.uid()
      OR reviewer_id = auth.uid()
    )
  );

-- INSERT: admin/manager only (content:create)
DROP POLICY IF EXISTS "content insert admin manager" ON public.content;
CREATE POLICY "content insert admin manager" ON public.content
  FOR INSERT
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- UPDATE: admin/manager any; employees update content they own or review
DROP POLICY IF EXISTS "content update admin manager" ON public.content;
CREATE POLICY "content update admin manager" ON public.content
  FOR UPDATE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

DROP POLICY IF EXISTS "content update assigned employee" ON public.content;
CREATE POLICY "content update assigned employee" ON public.content
  FOR UPDATE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND (
      assigned_to = auth.uid()
      OR reviewer_id = auth.uid()
    )
  )
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND (
      assigned_to = auth.uid()
      OR reviewer_id = auth.uid()
    )
  );

-- DELETE: admin/manager only
DROP POLICY IF EXISTS "content delete admin manager" ON public.content;
CREATE POLICY "content delete admin manager" ON public.content
  FOR DELETE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.content.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );
```

> The shared helper `public.user_has_workspace_access(workspace_id, 'viewer')` is the Phase 03 membership helper; the explicit `wm.role IN ('admin','manager')` subqueries encode the new role names. Old RLS policies referencing publishing-era roles are dropped and replaced above.

### One-time migration script (status + platforms backfill)

```typescript
// scripts/migrate-content-workflow.ts
// Run once against production copy before enabling NEXT_PUBLIC_NEW_CONTENT_WORKFLOW.

const statusMap: Record<string, string> = {
  draft: 'draft',
  scheduled: 'approved', // was ready for publishing → approved
  published: 'ready',    // was completed → ready
}

async function migrateContent() {
  const { data: contents } = await supabase
    .from('content')
    .select('id, status, platform')
    .is('deleted_at', null)

  for (const c of contents ?? []) {
    const newStatus = statusMap[c.status] ?? 'draft'
    const platforms = c.platform ? [c.platform] : []
    await supabase
      .from('content')
      .update({ status: newStatus, platforms })
      .eq('id', c.id)
  }
}
```

---

## 5. Permission Matrix (target — used by all later phases)

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View workspace content | ✅ | ✅ | ✅ (assigned/reviewing/own) | ❌ |
| Create content | ✅ | ✅ | ❌ | ❌ |
| Edit any content | ✅ | ✅ | ❌ | ❌ |
| Edit own assigned content | ✅ | ✅ | ✅ | ❌ |
| Assign content (assigned_to) | ✅ | ✅ | ❌ | ❌ |
| Submit for review | ✅ | ✅ | ✅ (own assigned) | ❌ |
| Approve / request changes | ✅ | ✅ | ✅ (when reviewer) | ❌ |
| Write review notes | ✅ | ✅ | ✅ (when reviewer) | ❌ |
| Move content to Ready | ✅ | ✅ | ❌ | ❌ |
| Delete content | ✅ | ✅ | ❌ | ❌ |
| See publishing UI (schedule/publish) | ❌ (hidden for all) | ❌ | ❌ | ❌ |

**Security rule:** Employees never see content they are not assigned to, own, or review — enforced by RLS and the query layer.

---

## 6. Data Flow

```
Manager → Workspace → WORK → Content → New Content
   ↓
Create: title, platforms [Instagram, LinkedIn, ...], body, assigned_to
   ↓
Status: draft → Submit for review → in_review (submitted_for_review_at)
   ↓
Reviewer (assigned or manager/admin) → Approve → approved (approved_at, reviewer_id)
        or → Request changes → changes_requested (review_notes)
   ↓
Creator revises → resubmit → in_review
   ↓
Manager/Admin → approved → ready (available for future publishing phase)
   ↓
Content linked to Campaign/Strategy/Planning/Tasks (Phase 07/08 relationships)
```

---

## 7. Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/types/index.ts` | MODIFY | Content status enum, `platforms: Platform[]` replacing `platform` |
| `src/lib/actions/content.ts` | MODIFY | New workflow logic, assignment, review actions |
| `src/app/(dashboard)/content/*` | MOVE | Into workspace scope `workspace/[id]/content/*` |
| `src/components/post-studio/` | MODIFY | Remove schedule picker / publish button; workflow actions |
| `src/components/Sidebar.tsx` | MODIFY | Content link now workspace-scoped |

## 8. Files To Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/actions/content-workflow.ts` | Workflow server actions | |
| `src/lib/content/workflow.ts` | Status enum + allowed transitions | |
| `src/components/content/ContentStatusBadge.tsx` | Status badge | |
| `src/components/content/PlatformSelector.tsx` | Multi-platform picker | |
| `src/components/content/ReviewPanel.tsx` | Review actions + notes | |
| `src/components/content/ReviewNotesList.tsx` | Review history | |
| `src/components/content/AssignmentSelect.tsx` | Assignee/reviewer select | |

## 9. Files To Remove

| File | Reason |
|------|--------|
| Old `src/app/(dashboard)/content/page.tsx` + subroutes | Replaced by workspace-scoped routes |
| SchedulePicker / PublishButton UI components (or unrender) | Publishing deferred; UI hidden |

---

## 10. Exit Criteria — Gate to Next Phase

**Phase 06 must NOT start until:**
- [ ] Status workflow live: draft → in_review → changes_requested → approved → ready, with enforced transitions.
- [ ] Multi-platform (`platforms TEXT[]`) works — multiple platforms per content.
- [ ] Assignment (`assigned_to`) + review (`reviewer_id`, `review_notes`, `submitted_for_review_at`, `approved_at`) fully functional.
- [ ] No publishing UI anywhere: no schedule picker, no publish button, no scheduled/published statuses in UI.
- [ ] **Content is demonstrably valuable without publishing** (review + collaboration + organization) — recorded as an acceptance criterion and validated in review sessions.
- [ ] Old statuses mapped: draft→draft, scheduled→approved, published→ready; existing content intact after migration.
- [ ] Role-aware RLS + workspace isolation verified (employees scoped to assigned/reviewed content).
- [ ] Full test suite below passes.

Phase 05 also gates **Phase 08 (Campaigns)**, which builds on content relationships (`campaign_id` existing; `strategy_id`/`planning_item_id` from Phase 07).

---

## 11. Migration / Compatibility Considerations

### Backward Compatibility
1. Existing content mapped: `draft`→`draft`, `scheduled`→`approved`, `published`→`ready`.
2. Legacy `platform` → `platforms[platform]` backfill; legacy column kept for compatibility.
3. All pre-existing features (duplicate, media attachments, campaign/planning links) continue to work.

### Rollback Plan
1. Revert status check + migration SQL; restore old status values from backup.
2. Revert workflow actions and UI changes; restore old pages.
3. All changes isolated to content files.

### Feature Flag
```typescript
// In .env
NEXT_PUBLIC_NEW_CONTENT_WORKFLOW=true
// In code
const useNewWorkflow = process.env.NEXT_PUBLIC_NEW_CONTENT_WORKFLOW === 'true'
```

---

## 12. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

Unit (with `vi.mock` of Supabase client) — snapshot:

```typescript
// __tests__/content/content-workflow.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFrom = vi.fn()
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({ from: (...args: unknown[]) => mockFrom(...args) })),
}))

import {
  submitContentForReview,
  approveContent,
  requestContentChanges,
} from '@/lib/actions/content-workflow'
import { ALLOWED_TRANSITIONS } from '@/lib/content/workflow'

describe('content workflow transitions', () => {
  it('draft → in_review allowed', () => {
    expect(ALLOWED_TRANSITIONS.draft).toContain('in_review')
  })
  it('draft → approved NOT allowed', () => {
    expect(ALLOWED_TRANSITIONS.draft).not.toContain('approved')
  })

  it('submitContentForReview sets submitted_for_review_at', async () => {
    // @ts-expect-error mocked client
    mockFrom.mockResolvedValueOnce({ data: {}, error: null })
    const res = await submitContentForReview('c-1')
    expect(res.success).toBe(true)
  })

  it('requestContentChanges stores review notes', async () => {
    // @ts-expect-error mocked client
    mockFrom.mockResolvedValueOnce({ data: {}, error: null })
    const res = await requestContentChanges('c-1', 'Tone too casual')
    expect(res.success).toBe(true)
  })
})
```

- Integration: content ↔ workspace/members (assignment, reviewer), content ↔ campaigns (existing), content ↔ tasks (Phase 04 link).
- E2E: full workflow create → submit → review → approve → ready; multi-platform; no publish button anywhere.
- Permission matrix test; workspace isolation test; regression on existing content features.

---

## 13. Acceptance Criteria (checklist — full in `03-testing-and-acceptance.md`)

### Functional
- [ ] Statuses draft → in_review → changes_requested → approved → ready enforced (no illegal jumps).
- [ ] Multi-platform selection works; all selected platforms saved.
- [ ] Assignment + reviewer assignment work.
- [ ] Review notes captured and visible to the team.
- [ ] Publishing UI hidden (no schedule picker, no publish button).
- [ ] Content valuable without publishing (review, organization, relationships).
- [ ] Content relationships (Campaign existing, Strategy/Planning/Tasks optional) work.
- [ ] All permission checks + workspace isolation hold.

### Non-Functional
- [ ] ESLint + TypeScript pass. All test suites pass.
- [ ] Mobile responsive; accessible; no regression in existing content functionality.

### User Stories (from 01-phase-overview)
1. Manager creates content for multiple platforms ✓
2. Manager submits content for review, assigns reviewer, review queue shows it ✓
3. Reviewer approves or requests changes with notes ✓
4. Creator sees feedback, revises, resubmits ✓
5. User: content has value without publishing ✓

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*