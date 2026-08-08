# Phase 08 — Campaigns + Media — Implementation Plan

---

## Overview

This phase elevates **Campaigns to a first-class module** and enhances the **Media library** so it supports marketing operations. Campaigns currently exist only inside Planning with CRUD actions but no dedicated pages, no visible status workflow, and no connection to the rest of the workspace. Media exists as a grid but lacks search, filtering, tags, and campaign links.

**Guiding rules for this phase:**
- Campaigns live at `/workspace/[id]/campaigns` (list) and `/workspace/[id]/campaigns/[id]` (detail) — workspace-first, like every other module.
- Campaign status workflow: **Planning → Active → Completed → Archived** — with clear, enforced transitions.
- Campaigns link to Tasks (`tasks.campaign_id`) and Content (`content.campaign_id`, already exists).
- Campaign start/end dates render as milestones in the Marketing Calendar (Phase 06) — no new calendar implementation.
- Media search + filtering + optional `tags[]` and `campaign_id` links.
- **No publishing or scheduling features are introduced anywhere in this phase — explicitly DEFERRED** (see `05-deferred-features.md`).
- Roles remain `admin`, `manager`, `employee` only; all permission checks go through `src/lib/permissions.ts` from Phase 03.

---

## Frontend Changes

### Routes
| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]/campaigns` | Campaign List Page | `src/app/(dashboard)/workspace/[id]/campaigns/page.tsx` | NEW — campaign list with filters/sorting |
| `/workspace/[id]/campaigns/new` | Campaign Form Page | `src/app/(dashboard)/workspace/[id]/campaigns/new/page.tsx` | NEW — create campaign |
| `/workspace/[id]/campaigns/[id]` | Campaign Detail Page | `src/app/(dashboard)/workspace/[id]/campaigns/[id]/page.tsx` | NEW — detail with KPIs, tasks, content, milestones |
| `/workspace/[id]/campaigns/[id]/edit` | Campaign Form Page | `src/app/(dashboard)/workspace/[id]/campaigns/[id]/edit/page.tsx` | NEW — edit campaign |

### Navigation (`src/components/Sidebar.tsx` — MODIFY)
Campaigns become a first-class navigation entry under **WORK**:

```
WORK
├── Dashboard
├── Tasks
├── Content
├── Media
└── Campaigns        ← NEW
```

What changes in the sidebar:
- `Planning` page no longer hosts campaign CRUD (campaign management moves to the new Campaigns module).
- Planning keeps only its planning/strategy content (Phase 07 scope).
- All routes resolve inside `/workspace/[id]/`.

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Planning page | MODIFY | `src/app/(dashboard)/workspace/[id]/planning/page.tsx` | Remove embedded campaign CRUD; keep planning items only. Existing campaign data untouched. |
| Sidebar | MODIFY | `src/components/Sidebar.tsx` | Add Campaigns link |

### Components

| Component | Change | File | Notes |
|-----------|--------|------|-------|
| CampaignList | NEW | `src/components/campaigns/CampaignList.tsx` | Table/grid with filters (status, priority, date) and sorting |
| CampaignCard | NEW | `src/components/campaigns/CampaignCard.tsx` | Card: name, status badge, color chip, progress, dates, KPIs summary |
| CampaignDetail | NEW | `src/components/campaigns/CampaignDetail.tsx` | Full campaign view (tabs: Overview / KPIs / Tasks / Content / Milestones) |
| CampaignForm | NEW | `src/components/campaigns/CampaignForm.tsx` | Create/edit fields: name, goal, priority, status, dates, description, color, KPIs |
| CampaignStatusBadge | NEW | `src/components/campaigns/CampaignStatusBadge.tsx` | Visual status indicator (Planning / Active / Completed / Archived) |
| CampaignProgressBar | NEW | `src/components/campaigns/CampaignProgressBar.tsx` | Progress from linked tasks (done/total) |
| CampaignKpiList | NEW | `src/components/campaigns/CampaignKpiList.tsx` | KPI display (name, target, current, unit, dates) |
| CampaignTasks | NEW | `src/components/campaigns/CampaignTasks.tsx` | Tasks filtered by `campaign_id`; **employees see only tasks assigned to them** |
| CampaignContent | NEW | `src/components/campaigns/CampaignContent.tsx` | Content filtered by `campaign_id` |
| CampaignCalendarMilestones | NEW | `src/components/campaigns/CampaignCalendarMilestones.tsx` | Data feed consumed by Phase 06 calendar overlay |
| MediaSearch | NEW | `src/components/media/MediaSearch.tsx` | Search by file name |
| MediaFilters | NEW | `src/components/media/MediaFilters.tsx` | Filter by type, tag, campaign, uploader |
| MediaTagEditor | NEW | `src/components/media/MediaTagEditor.tsx` | Editable `tags[]` per asset |
| MediaCampaignLink | NEW | `src/components/media/MediaCampaignLink.tsx` | Attach media to a campaign |

---

## Backend Changes

### Server Actions (`src/lib/actions/campaign.ts` — MODIFY)

| Action | Change | Permissions | Notes |
|--------|--------|-------------|-------|
| `createCampaign()` | MODIFY | manager, admin | Validates name + dates; defaults status `planning`; writes activity via Phase 09 trigger (once live) |
| `updateCampaign()` | MODIFY | manager, admin | Only members of the workspace |
| `deleteCampaign()` | MODIFY | admin only | Cascade-safe: clear `campaign_id` refs (SET NULL) |
| `getCampaigns()` | MODIFY | all workspace members | Workspace-scoped; supports status/priority filters + sorting |
| `getCampaignById()` | MODIFY | all workspace members | Detail + KPIs + task/content counts + progress |
| `setCampaignStatus()` | NEW | manager, admin | Enforces the workflow below |
| `getCampaignTasks()` / `getCampaignContent()` | NEW | all members (`employee` sees only assigned) | Filter by `campaign_id` |

### Campaign Status Workflow (enforced on the server)

```
Planning → Active → Completed → Archived
     ↑        |          |
     └────────┴──────────┘ (never re-enters from Archived)
```

- **Planning → Active**: allowed (campaign can begin).
- **Active → Completed:** allowed (campaign finished).
- **Completed → Archived:** allowed (cleanup).
- **Any → Planning:** allowed for corrections EXCEPT from `Archived`.
- **Archived:** terminal — requires Admin intervention to change.
- Any invalid transition returns an error and is also surfaced in the UI (buttons disabled).

### Server Actions (`src/lib/actions/media.ts` — MODIFY)

| Action | Change | Permissions | Notes |
|--------|--------|-------------|-------|
| `uploadMedia()` | MODIFY | all members (`media:upload` = employee) | Upload remains workspace-scoped |
| `deleteMedia()` | MODIFY | admin, manager; employee for own uploads only | Ownership check needed |
| `searchMedia()` | NEW | all members | Name + type + tags + campaign filters |
| `updateMediaTags()` | NEW | all members | Edits `tags[]` |
| `linkMediaToCampaign()` | NEW | all members | Sets `media.campaign_id` |

### Permission Utilities (`src/lib/permissions.ts` — MODIFY)

```typescript
// New capabilities consumed by this phase
'campaigns:create': 'manager',       // admin + manager
'campaigns:update': 'manager',       // incl. status transitions
'campaigns:delete': 'admin',
'campaigns:view': 'employee',        // all workspace members
'media:view': 'employee',            // all workspace members
'media:upload': 'employee',
'media:delete:any': 'manager',
'media:delete:own': 'employee',
```

**Security rule for employees:** in campaign detail (Tasks tab), only tasks where `assignee_id = current_user` are visible; KPI and progress data remain readable (aggregate only — no personal data of other members leaked beyond assignment counts).

---

## Database Changes

### Modified Tables

```sql
-- 1. Campaigns: descriptive + color + KPI fields
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS kpis JSONB,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS color TEXT;

-- 2. Tasks: link to a campaign (Phase 04 tasks table)
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL;

-- 3. Media: tags + campaign link (media table existing, workspace-scoped)
ALTER TABLE public.media
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

-- 4. Indexes
CREATE INDEX IF NOT EXISTS campaigns_status_idx ON public.campaigns (status);
CREATE INDEX IF NOT EXISTS campaigns_dates_idx  ON public.campaigns (start_date, end_date);
CREATE INDEX IF NOT EXISTS campaigns_kpis_idx   ON public.campaigns (kpis) WHERE kpis IS NOT NULL;
CREATE INDEX IF NOT EXISTS tasks_campaign_idx   ON public.tasks (campaign_id);
CREATE INDEX IF NOT EXISTS media_campaign_idx   ON public.media (workspace_id, campaign_id);
CREATE INDEX IF NOT EXISTS media_tags_idx       ON public.media (tags);
```

### KPI Schema (`campaigns.kpis`)

```json
{
  "kpis": [
    {
      "id": "b6f8a7c9-11e0-4f1e-9e8b-5d8c1a2b3c4d",
      "name": "Post engagements",
      "target": 5000,
      "current": 3200,
      "unit": "count",
      "start_date": "2026-08-10",
      "end_date": "2026-11-30"
    }
  ]
}
```

KPIs are JSONB (schema-free for MVP). Derived metrics (completion %, progress bar, success rate) are computed in `src/lib/analytics/metrics.ts` (shared with Phase 09).

### Calendar Integration (Phase 06)
- Campaign start/end dates are added as **milestone events** in the calendar feed (`getCalendarEvents()`).
- No separate events table — campaign rows are the source of truth; calendar displays them read-only.
- Milestones visible to all workspace members.

---

## Permission Matrix (Target)

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Campaign list | ✅ | ✅ | ✅ | ❌ (Login) |
| View Campaign detail (KPIs, progress) | ✅ | ✅ | ✅ | ❌ |
| Create Campaign | ✅ | ✅ | ❌ | ❌ |
| Edit Campaign (fields/KPIs/description/color) | ✅ | ✅ | ❌ | ❌ |
| Change Campaign status (workflow) | ✅ | ✅ | ❌ | ❌ |
| Delete Campaign | ✅ | ❌ | ❌ | ❌ |
| View campaign tasks | ✅ | ✅ | ✅ (assigned only) | ❌ |
| View campaign content | ✅ | ✅ | ✅ | ❌ |
| View Media library | ✅ | ✅ | ✅ | ❌ |
| Search/filter media (search, type, tags, campaign) | ✅ | ✅ | ✅ | ❌ |
| Upload Media | ✅ | ✅ | ✅ | ❌ |
| Edit/Delete own media | ✅ | ✅ | ✅ | ❌ |
| Edit/Delete ANY media (incl. other members) | ✅ | ✅ | ❌ | ❌ |
| Edit campaign link on media | ✅ | ✅ | ❌ | ❌ |
| View Calendar milestones | ✅ | ✅ | ✅ | ❌ |
| Publish/Schedule content | ❌ | ❌ | ❌ | ❌ (DEFERRED — never in MVP) |

---

## Data Flow

```
Manager creates Campaign (Planning default)
  ↓
Manager assigns Tasks (task.campaign_id) — existing task flow
Manager tags/link Media → campaign (media.campaign_id)
  ↓
Manager sets status → Active (dates drive Calendar milestone)
  ↓
Tasks progress → progress bar derived; KPIs tracked (JSONB)
  ↓
Active → Completed (when campaign ends) → Archived (cleanup)
  ↓
All reads go through requireWorkspaceAccess() + RLS (workspace-scoped)
```

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/components/Sidebar.tsx` | MODIFY | Add Campaigns under WORK |
| `src/lib/actions/campaign.ts` | MODIFY | Enhance CRUD + status + KPI + filter queries |
| `src/lib/actions/media.ts` | MODIFY | Search/filter/tags/campaign link |
| `src/app/(dashboard)/workspace/[id]/planning/page.tsx` | MODIFY | Remove campaign CRUD (moved to Campaigns module) |
| `src/lib/permissions.ts` | MODIFY | New capabilities |
| `src/components/calendar/*` (Phase 06 calendar) | MODIFY | Render campaign milestone events |
| `src/types/index.ts` | MODIFY | Campaign `kpis`, `color`, `description`; Media `tags`, `campaign_id` |

## Files To Create

| File | Description | Notes |
|------|-------------|-------|
| `src/app/(dashboard)/workspace/[id]/campaigns/page.tsx` | Campaign list page | Main campaign page |
| `src/app/(dashboard)/workspace/[id]/campaigns/new/page.tsx` | Create campaign page | |
| `src/app/(dashboard)/workspace/[id]/campaigns/[id]/page.tsx` | Campaign detail page | |
| `src/app/(dashboard)/workspace/[id]/campaigns/[id]/edit/page.tsx` | Edit campaign page | |
| `src/components/campaigns/CampaignList.tsx` | List with filters + sorting | |
| `src/components/campaigns/CampaignCard.tsx` | Card (status, progress, KPIs) | |
| `src/components/campaigns/CampaignStatusBadge.tsx` | Planning/Active/Completed/Archived | |
| `src/components/campaigns/CampaignProgressBar.tsx` | Derived from tasks | |
| `src/components/campaigns/CampaignKpiList.tsx` | KPI read display | |
| `src/components/campaigns/CampaignForm.tsx` | Create/edit form (incl. KPIs) | |
| `src/components/campaigns/CampaignDetail.tsx` | Detail view (tabs) | |
| `src/components/campaigns/CampaignTasks.tsx` | Task filter by campaign | |
| `src/components/campaigns/CampaignContent.tsx` | Content filter by campaign | |
| `src/components/campaigns/CampaignCalendarMilestones.tsx` | Milestone feed | |
| `src/components/campaigns/index.ts` | Barrel export | |
| `src/components/media/MediaSearch.tsx` | Search bar | |
| `src/components/media/MediaFilters.tsx` | Type/tags/campaign/uploader | |
| `src/components/media/MediaTagEditor.tsx` | Tags editing | |
| `src/components/media/MediaCampaignLink.tsx` | Campaign link | |

## Files To Remove

**None** — all campaign/media files are modified, not deleted.

---

## 9. Exit Criteria — Gate/Exit (Gate to Phase 09)

**Phase 09 (Analytics+Reports) must NOT start until:**
- [ ] Campaigns first-class module live: routes `/workspace/[id]/campaigns` and `/workspace/[id]/campaigns/[id]` render, CRUD works, campaign appears in WORK navigation.
- [ ] Status workflow works: Planning → Active → Completed → Archived with invalid transitions rejected (server + UI).
- [ ] Campaign→Tasks and Campaign→Content links live (`tasks.campaign_id`, `content.campaign_id`) and are browsable from campaign detail.
- [ ] Campaign start/end dates visible as milestones in the Marketing Calendar (read-only).
- [ ] KMIs (KPIs) JSON managed in campaign form & displayed on detail; progress derived from tasks.
- [ ] Media search + filtering (type/tags/campaign) live on `/workspace/[id]/media`; tags labels work.
- [ ] Permissions matrix enforced — all members can view campaigns/media; only manager/admin create/edit/status; only admin deletes.
- [ ] Workspace isolation verified — campaign/media data of workspace A never leaks into workspace B (RLS tests pass).
- [ ] No publishing/scheduling surfaced — feature deferred; sidebar/list contains no publish/schedule entry.
- [ ] All regression, permission, isolation, E2E tests pass.

---

## 10. Migration / Compatibility Considerations

### Backward Compatibility
1. Existing campaigns remain untouched (columns added `IF NOT EXISTS`).
2. Planning work existing data intact — only the UI location changes.
3. Media assets keep working; `tags` defaults to `[]` (never null).
4. `task.campaign_id` and `media.campaign_id` are nullable — no foreign-key breakage.

### Rollback Plan
1. Revert Sidebar + campaign pages.
2. Revert media search/filters/components.
3. Revert migrations (drop new columns; data untouched).
4. All changes isolated to phase-08 files respecting `05-deferred-features.md`.

### Feature Flag
```
NEXT_PUBLIC_CAMPAIGNS_FIRST_CLASS=true
NEXT_PUBLIC_MEDIA_ENHANCED=true
```

---

## 11. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

- Unit: status transition validation, KPI arithmetic, search/filter logic, permission helpers.
- Integration: campaign→task, campaign→content, campaign→calendar milestone, media→campaign.
- E2E: full campaign life flow (create → active → complete → archive), delete, filters, media search.
- Permission: full matrix row-by-row.
- Workspace Isolation: campaign/media ownership per workspace.
- Regression: planning, content, calendar unaffected; legacy media grid paths still resolve.

---

## 12. Acceptance Criteria (checklist — full in `03-testing-and-acceptance.md`)

### Functional Requirements
- [ ] Campaigns reachable from sidebar (WORK group).
- [ ] Campaign list with filters (status, priority) + sorting.
- [ ] Campaign detail: name, goal, dates, status, description, KPIs, tasks, content, progress.
- [ ] Status flow  Planning → Active → Completed → Archived enforced.
- [ ] Campaign date milestones visible in Calendar.
- [ ] Media search + filter by type/tags/campaign.
- [ ] Media upload/tag/link to campaign.
- [ ] All permission + isolation requirements pass.

### Non-Functional Requirements
- [ ] ESLint + TypeScript pass (`npm run lint`, `npm run typecheck`).
- [ ] All tests pass (unit/integration/permission/isolation/regression/e2e).
- [ ] Mobile responsive, accessible.

### User Stories
1. Manager: see all campaigns in one place, filter+sort, status at a glance.
2. Manager: view campaign details (KPIs, tasks, content).
3. Manager: create campaigns and set statuses.
4. User/Employee: milestones in the calendar.
5. User/Employee: find media quickly with search + filters.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*