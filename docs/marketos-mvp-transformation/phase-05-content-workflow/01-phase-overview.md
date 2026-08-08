# Phase 05 — Content Workflow

---

## Objective

Update the **Content module** to remove publishing dependency and implement a **review workflow** that makes content valuable without scheduling.

---

## Why This Phase Exists

### Current Problem
The current Content module is **publishing-centric**:
1. **Status workflow**: draft → scheduled → published
2. **Tied to publishing**: Content only has value when published
3. **Platform-specific**: Each content is for a single platform
4. **Publishing UI**: Schedule picker, publish button, etc.

This doesn't align with the new MVP direction where **publishing is deferred**.

### Solution
Transform Content into a **content creation and review workflow**:
1. **New status workflow**: Draft → In Review → Changes Requested → Approved → Ready
2. **Multi-platform**: One content can target multiple platforms
3. **Review-focused**: Content has value through the review process
4. **Standalone value**: Content is useful without publishing
5. **Hidden publishing UI**: Remove publishing-specific elements from UI

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Content Page | ✅ Implemented | `src/app/(dashboard)/content/page.tsx` | List view |
| Content Detail | ✅ Implemented | `src/app/(dashboard)/content/[id]/page.tsx` | Individual content |
| Content New | ✅ Implemented | `src/app/(dashboard)/content/new/page.tsx` | Creation form |
| Content CRUD | ✅ Implemented | `src/lib/actions/content.ts` | Full CRUD |
| Content Fields | ✅ Implemented | `src/types/index.ts` | Platform, title, caption, status, etc. |
| Content Editor | ✅ Implemented | TipTap | Rich text editor |
| Content Duplicate | ✅ Implemented | `duplicateContent()` | Copy functionality |
| Content Status | ✅ Implemented | draft, scheduled, published | Publishing-centric |
| Content Workflow | ⚠️ Partial | Lines 170-185 | Syncs to planning |
| Media Attachments | ✅ Implemented | `media_urls` | Cloudinary integration |
| Campaign Linking | ✅ Implemented | `campaign_id` | Content → Campaign |
| Planning Linking | ✅ Implemented | Lines 170-185 | Status sync to planning |

---

## Target State

### What Should Exist After This Phase

1. **New Content Status Workflow**
   - **Draft**: New content, being worked on
   - **In Review**: Submitted for review
   - **Changes Requested**: Needs revisions
   - **Approved**: Approved and ready
   - **Ready**: Ready for next steps (future: publishing)

2. **Multi-Platform Support**
   - One content can select multiple target platforms
   - Platform array field (replaces single platform field)
   - Platform-specific adaptations (future)

3. **Content Assignment**
   - Assign content to workspace members
   - Reviewer assignment
   - Clear ownership

4. **Review Workflow**
   - Submit for review
   - Request changes
   - Approve content
   - Review notes

5. **Hidden Publishing UI**
   - Remove schedule picker
   - Remove publish button
   - Remove publishing-specific statuses from UI
   - Keep data for future compatibility

6. **Content Relationships**
   - Link to Campaigns (existing)
   - Link to Strategy (optional)
   - Link to Planning (existing)
   - Link to Tasks (optional)

---

## Scope

### Included in Phase 05

| Item | Description | Type |
|------|-------------|------|
| Content Status Update | New workflow statuses | MODIFY |
| Multi-Platform Field | Platform array | MODIFY |
| Content Assignment | Assign to workspace members | NEW |
| Review Workflow | Submit, request changes, approve | NEW |
| Review Notes | Feedback on content | NEW |
| Publishing UI Removal | Hide publishing elements | MODIFY |
| Content Relationships | Links to other modules | NEW |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Publishing Functionality | Auto-publishing | DEFER (POST-MVP) |
| Platform-Specific Adaptation | Platform variations | DEFER (nice-to-have) |
| Content Templates | Pre-built templates | DEFER (nice-to-have) |
| Content Scheduling | Calendar scheduling | DEFER (POST-MVP) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace layout must exist
- Phase 03 (Team Roles) - Role model must be implemented

### Can Run in Parallel With
- Phase 04 (Task Management) - No hard dependencies

### Blocks Next Phase
- Phase 06 (Marketing Calendar) depends on Content for event data
- Phase 08 (Campaigns) depends on Content relationships

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking existing content | High | Test thoroughly, maintain backward compatibility |
| Data migration issues | Medium | Create migration script for status mapping |
| Multi-platform complexity | Medium | Keep implementation simple |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Users confused by new workflow | Medium | Clear UI, onboarding hints |
| Content feels less valuable without publishing | Medium | Emphasize review and collaboration value |

---

## Definition of Done

### Functional Requirements
- [ ] Content status workflow is updated (Draft → In Review → Changes Requested → Approved → Ready)
- [ ] Multi-platform selection works (select multiple platforms per content)
- [ ] Content assignment works (assign to workspace members)
- [ ] Review workflow works (submit for review, request changes, approve)
- [ ] Review notes work (feedback on content)
- [ ] Publishing UI is hidden (schedule picker, publish button)
- [ ] Content relationships work (Campaign, Strategy, Planning, Tasks)
- [ ] All existing content functionality still works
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
1. **As a Manager, I want to create content for multiple platforms so I can reuse work**
   - [ ] I can create a new content item
   - [ ] I can select multiple platforms (Instagram, Facebook, etc.)
   - [ ] The content is saved with all selected platforms

2. **As a Manager, I want to submit content for review so the team can provide feedback**
   - [ ] I can change content status to "In Review"
   - [ ] I can assign a reviewer
   - [ ] The reviewer receives a notification
   - [ ] The content appears in the review queue

3. **As a Reviewer, I want to approve or request changes on content so we maintain quality**
   - [ ] I can see content submitted for my review
   - [ ] I can approve content (status → Approved)
   - [ ] I can request changes with notes (status → Changes Requested)
   - [ ] The creator receives a notification

4. **As a Creator, I want to see feedback on my content so I can improve it**
   - [ ] I can see review notes on my content
   - [ ] I can update content based on feedback
   - [ ] I can resubmit for review (status → In Review)

5. **As a User, I want content to be valuable without publishing so the MVP is useful**
   - [ ] Content has value through the review process
   - [ ] Content can be organized and managed
   - [ ] Content can be linked to campaigns and strategy
   - [ ] Publishing UI is not required for content to be useful

---

## Expected Result

After this phase, users will have:

1. **Standalone Content Value**
   - Content is valuable without publishing
   - Review workflow provides structure
   - Multi-platform support increases efficiency

2. **Improved Collaboration**
   - Clear assignment of content
   - Structured review process
   - Feedback mechanism

3. **Foundation for Future**
   - Content ready for future publishing integration
   - Content relationships support workflow
   - Multi-platform ready for platform-specific adaptations

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/types/index.ts` | MODIFY | Update Content type (status enum, platforms array) |
| `src/lib/actions/content.ts` | MODIFY | Update workflow logic, add assignment |
| `src/app/(dashboard)/content/page.tsx` | MODIFY | Update list view for new workflow |
| `src/app/(dashboard)/content/[id]/page.tsx` | MODIFY | Update detail page for new workflow |
| `src/app/(dashboard)/content/new/page.tsx` | MODIFY | Update creation form for multi-platform |
| `src/components/post-studio/` | MODIFY | Update for new workflow |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/actions/content-workflow.ts` | Workflow utilities | Status transitions, validation |
| `src/components/content/ContentStatusBadge.tsx` | Status badge | Visual indicator for status |
| `src/components/content/PlatformSelector.tsx` | Multi-platform selector | Platform picker component |
| `src/components/content/ReviewPanel.tsx` | Review panel | Review notes and actions |

---

## Database Changes

### Modified Tables

```sql
-- Update content table
ALTER TABLE public.content 
  ADD COLUMN IF NOT EXISTS platforms TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_notes TEXT,
  ADD COLUMN IF NOT EXISTS submitted_for_review_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- Update status enum to include new workflow states
-- Note: This requires careful migration of existing data

-- Add indexes
CREATE INDEX IF NOT EXISTS content_assigned_to_idx ON public.content (workspace_id, assigned_to);
CREATE INDEX IF NOT EXISTS content_reviewer_idx ON public.content (workspace_id, reviewer_id);
CREATE INDEX IF NOT EXISTS content_platforms_idx ON public.content (workspace_id) WHERE platforms IS NOT NULL;
```

### Migration Script

```typescript
// Migration script to update existing content
// Run this as a one-time migration

async function migrateContent() {
  // Map old statuses to new workflow
  const statusMap: Record<string, string> = {
    'draft': 'draft',
    'scheduled': 'approved', // Map scheduled to approved (ready for publishing)
    'published': 'ready', // Map published to ready (completed)
  }

  // Update statuses
  const { data: contents } = await supabase
    .from('content')
    .select('id, status')
    .is('deleted_at', null)

  for (const content of contents || []) {
    const newStatus = statusMap[content.status] || 'draft'
    await supabase
      .from('content')
      .update({ status: newStatus })
      .eq('id', content.id)
  }

  // Set platforms based on existing platform field
  const { data: allContents } = await supabase
    .from('content')
    .select('id, platform')
    .is('deleted_at', null)

  for (const content of allContents || []) {
    if (content.platform) {
      await supabase
        .from('content')
        .update({ platforms: [content.platform] })
        .eq('id', content.id)
    }
  }
}
```

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Content** - Map old statuses to new workflow:
   - `draft` → `draft`
   - `scheduled` → `approved` (was ready for publishing)
   - `published` → `ready` (was completed)

2. **Existing Platform Field** - Migrate to platforms array

3. **Existing Functionality** - All existing features continue to work

### Rollback Plan
If issues arise:
1. Revert status enum changes
2. Revert platform field changes
3. Revert UI changes
4. All changes are isolated to specific files

### Feature Flag
Consider adding a feature flag to toggle the new workflow:
```typescript
// In .env
NEXT_PUBLIC_NEW_CONTENT_WORKFLOW=true

// In code
const useNewWorkflow = process.env.NEXT_PUBLIC_NEW_CONTENT_WORKFLOW === 'true'
```

---

## Testing Strategy

### Unit Tests
- Test content status transitions
- Test multi-platform selection
- Test content assignment
- Test review workflow
- Test content validation

### Integration Tests
- Test content + workspace integration
- Test content + members integration
- Test content + campaigns integration
- Test content + tasks integration (if implemented)

### E2E Tests
- Test full content workflow (create → submit → review → approve)
- Test multi-platform selection
- Test content assignment
- Test review notes

### Permission Tests
- Test content access control (Admin, Manager, Employee)
- Test content assignment permissions
- Test content editing permissions

### Workspace Isolation Tests
- Test that content is workspace-scoped
- Test that users only see their workspace's content
- Test that users only see assigned content (Employees)

### Regression Tests
- Test all existing content functionality still works

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
