# Phase 08 — Campaigns + Media

---

## Objective

**Elevate Campaigns to a first-class module** and enhance the **Media library** to better support marketing operations.

---

## Why This Phase Exists

### Current Problem
1. **Campaigns are not first-class**
   - Campaigns exist but are hidden in Planning
   - No dedicated campaign pages
   - Limited campaign management
   - Not in main navigation

2. **Media library is basic**
   - Works but could be more useful
   - No connections to tasks/campaigns
   - Limited organization

### Solution
1. **Elevate Campaigns**
   - Add Campaigns to main navigation
   - Create dedicated campaign pages (list, detail)
   - Enhance campaign management
   - Connect campaigns to Tasks and Content
   - Add campaign milestones to Calendar

2. **Enhance Media**
   - Connect media to Tasks (optional)
   - Connect media to Campaigns (optional)
   - Improve media organization
   - Add media search and filtering

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Campaign Actions | ✅ Implemented | `src/lib/actions/campaign.ts` | CRUD operations |
| Campaign Fields | ✅ Implemented | Lines 36-48 | Name, goal, priority, status, dates |
| Campaign List | ❌ Not Implemented | N/A | No dedicated page |
| Campaign Detail | ❌ Not Implemented | N/A | No dedicated page |
| Campaign Counts | ✅ Implemented | `getCampaignPostCounts()` | Content linking |
| Campaign DB | ⚠️ Implied | Referenced in code | Table exists |
| Media Page | ✅ Implemented | `src/app/(dashboard)/media/page.tsx` | Grid view |
| Media Components | ✅ Implemented | `MediaBrowser`, `MediaGrid`, `MediaUpload` | Full set |
| Media Actions | ✅ Implemented | `src/lib/actions/media.ts` | CRUD operations |
| Media DB | ✅ Implemented | `media` table | Workspace-scoped |

---

## Target State

### What Should Exist After This Phase

1. **Campaigns as First-Class Module**
   - Campaigns in main navigation (under WORK or STRATEGY)
   - Dedicated campaign list page
   - Dedicated campaign detail page
   - Enhanced campaign management

2. **Campaign Features**
   - Campaign CRUD (already exists, enhance UI)
   - Campaign fields: name, goal, priority, status, dates, description, KPIs
   - Campaign list with filtering and sorting
   - Campaign detail with full information
   - Campaign tasks (filter tasks by campaign)
   - Campaign content (filter content by campaign)
   - Campaign milestones in Calendar

3. **Campaign Status Workflow**
   - Planning → Active → Completed → Archived
   - Clear status transitions
   - Visual status indicators

4. **Enhanced Media Library**
   - Media organization (folders/tags - if time permits)
   - Media search
   - Media filtering
   - Media connections to Tasks (optional)
   - Media connections to Campaigns (optional)

---

## Scope

### Included in Phase 08

| Item | Description | Type |
|------|-------------|------|
| Campaign Navigation | Add to sidebar | NEW |
| Campaign List Page | Dedicated list page | NEW |
| Campaign Detail Page | Dedicated detail page | NEW |
| Campaign List Components | List, filters, sorting | NEW |
| Campaign Detail Components | Full campaign view | NEW |
| Campaign Status Workflow | Planning → Active → Completed → Archived | NEW |
| Campaign KPIs | Key performance indicators | NEW |
| Campaign Tasks | Filter tasks by campaign | NEW |
| Campaign Content | Filter content by campaign | MODIFY |
| Campaign Calendar | Milestones in calendar | NEW |
| Media Organization | Folders/tags (if time) | NEW |
| Media Search | Search functionality | NEW |
| Media Filtering | Filter by type, tags, etc. | NEW |
| Media Connections | Link to tasks/campaigns | NEW |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Campaign Templates | Pre-built templates | DEFER (nice-to-have) |
| Campaign Analytics | Advanced analytics | DEFER (Phase 09) |
| Campaign Reports | Dedicated reports | DEFER (Phase 09) |
| Advanced Media DAM | Full DAM system | DEFER (future) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace layout must exist
- Phase 03 (Team Roles) - Role model must be implemented
- Phase 04 (Tasks) - Task module must be implemented (for campaign tasks)
- Phase 05 (Content) - Content workflow must be implemented (for campaign content)
- Phase 06 (Calendar) - Marketing calendar must be implemented (for milestones)

### Can Run in Parallel With
- Phase 07 (Strategy + Planning) - No hard dependencies
- Phase 09 (Analytics) - Can start if Phase 04-06 are complete

### Blocks Next Phase
- Phase 09 (Analytics) can include campaign metrics

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Complex campaign features | Medium | Start with simplest version, iterate |
| Performance with many campaigns | Medium | Implement pagination, lazy loading |
| Media organization complexity | Medium | Keep simple for MVP |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Campaigns feel too simple | Medium | Focus on core value, iterate later |
| Media library feels incomplete | Medium | Focus on core functionality |

---

## Definition of Done

### Functional Requirements
- [ ] Campaigns are in main navigation
- [ ] Campaign list page works
- [ ] Campaign detail page works
- [ ] Campaign CRUD works
- [ ] Campaign status workflow works (Planning → Active → Completed → Archived)
- [ ] Campaign KPIs work
- [ ] Campaign tasks work (filter tasks by campaign)
- [ ] Campaign content works (filter content by campaign)
- [ ] Campaign milestones appear in calendar
- [ ] Media library is enhanced (search, filtering)
- [ ] Media connections work (optional: link to tasks/campaigns)
- [ ] All existing campaign/media functionality still works
- [ ] All permission checks work
- [ ] All workspace isolation works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### Acceptance Criteria

#### User Stories
1. **As a Manager, I want to see all campaigns in one place so I can track marketing initiatives**
   - [ ] I can access the Campaigns page from the sidebar
   - [ ] I can see a list of all campaigns
   - [ ] I can filter and sort campaigns
   - [ ] I can see campaign status at a glance

2. **As a Manager, I want to view campaign details so I can understand the initiative**
   - [ ] I can click on a campaign to see details
   - [ ] I can see campaign name, goal, dates, status
   - [ ] I can see campaign KPIs
   - [ ] I can see campaign tasks
   - [ ] I can see campaign content

3. **As a Manager, I want to create campaigns so I can organize marketing initiatives**
   - [ ] I can create a new campaign
   - [ ] I can set campaign name, goal, dates, priority
   - [ ] The campaign is saved and appears in the list

4. **As a User, I want campaign milestones to appear in the calendar so I can track deadlines**
   - [ ] Campaign start date appears in calendar
   - [ ] Campaign end date appears in calendar
   - [ ] Campaign milestones appear in calendar
   - [ ] I can see campaign events alongside other events

5. **As a User, I want to find media easily so I can use assets efficiently**
   - [ ] I can search media by name
   - [ ] I can filter media by type
   - [ ] I can filter media by tags (if implemented)
   - [ ] I can find what I need quickly

---

## Expected Result

After this phase, users will have:

1. **First-Class Campaigns**
   - Campaigns are a core module
   - Dedicated pages and UI
   - Connected to Tasks and Content
   - Integrated with Calendar

2. **Enhanced Media Library**
   - Better organization
   - Improved search and filtering
   - Connections to work modules

3. **Connected Marketing Work**
   - Campaigns tie together Tasks, Content, and Calendar
   - Media supports all marketing work
   - Clear value for marketing operations

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/components/Sidebar.tsx` | MODIFY | Add Campaigns to navigation |
| `src/lib/actions/campaign.ts` | MODIFY | Enhance for new features |
| `src/lib/actions/media.ts` | MODIFY | Add search/filter |
| `src/app/(dashboard)/planning/page.tsx` | MODIFY | Remove campaigns (now first-class) |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/app/(dashboard)/workspace/[id]/campaigns/page.tsx` | Campaign list page | Main campaign page |
| `src/app/(dashboard)/workspace/[id]/campaigns/[id]/page.tsx` | Campaign detail page | Individual campaign |
| `src/app/(dashboard)/workspace/[id]/campaigns/new/page.tsx` | Create campaign page | Campaign creation |
| `src/components/campaigns/CampaignList.tsx` | List component | Campaign list with filters |
| `src/components/campaigns/CampaignCard.tsx` | Card component | Campaign card for list |
| `src/components/campaigns/CampaignDetail.tsx` | Detail component | Full campaign view |
| `src/components/campaigns/CampaignForm.tsx` | Form component | Create/edit campaign |
| `src/components/campaigns/CampaignStatusBadge.tsx` | Status badge | Visual status indicator |
| `src/components/campaigns/CampaignTasks.tsx` | Tasks component | Tasks filtered by campaign |
| `src/components/campaigns/CampaignContent.tsx` | Content component | Content filtered by campaign |
| `src/components/campaigns/CampaignCalendar.tsx` | Calendar component | Campaign milestones |
| `src/components/campaigns/index.ts` | Barrel export | Export all campaign components |
| `src/components/media/MediaSearch.tsx` | Search component | Media search |
| `src/components/media/MediaFilters.tsx` | Filters component | Media filtering |

---

## Database Changes

### Modified Tables

```sql
-- Add KPIs to campaigns
ALTER TABLE public.campaigns 
  ADD COLUMN IF NOT EXISTS kpis JSONB,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS color TEXT;

-- Add campaign link to tasks (if not already there)
ALTER TABLE public.tasks 
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL;

-- Add campaign link to media (optional)
ALTER TABLE public.media 
  ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

-- Add indexes
CREATE INDEX IF NOT EXISTS campaigns_kpis_idx ON public.campaigns (kpis) WHERE kpis IS NOT NULL;
CREATE INDEX IF NOT EXISTS tasks_campaign_idx ON public.tasks (campaign_id);
CREATE INDEX IF NOT EXISTS media_campaign_idx ON public.media (campaign_id);
CREATE INDEX IF NOT EXISTS media_tags_idx ON public.media (tags);
```

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Campaigns** - All existing campaign data remains unchanged
2. **Existing Media** - All existing media data remains unchanged
3. **Existing Functionality** - All existing features continue to work

### Rollback Plan
If issues arise:
1. Revert campaign changes
2. Revert media changes
3. Revert UI changes
4. All changes are isolated to specific files

### Feature Flag
Consider adding feature flags for new features:
```typescript
// In .env
NEXT_PUBLIC_CAMPAIGNS_FIRST_CLASS=true
NEXT_PUBLIC_MEDIA_ENHANCED=true
```

---

## Testing Strategy

### Unit Tests
- Test campaign CRUD
- Test campaign status transitions
- Test campaign KPIs
- Test media search and filtering

### Integration Tests
- Test campaigns + tasks integration
- Test campaigns + content integration
- Test campaigns + calendar integration
- Test media + campaigns integration (if implemented)
- Test media + tasks integration (if implemented)

### E2E Tests
- Test campaign workflow (create, view, edit, delete)
- Test campaign detail page
- Test campaign tasks filtering
- Test campaign content filtering
- Test campaign milestones in calendar
- Test media search and filtering

### Permission Tests
- Test campaign access control
- Test media access control

### Workspace Isolation Tests
- Test that campaigns are workspace-scoped
- Test that media is workspace-scoped

### Regression Tests
- Test all existing campaign/media functionality still works

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
