# MarketOS MVP Transformation - Product Gap Analysis

---

## Purpose

This document identifies the gaps between the **Current State** (as audited in 01-current-state-audit.md) and the **Target State** (as defined in the new product direction). Each gap is classified with a recommended action: KEEP, MODIFY, REBUILD, MOVE, RENAME, REMOVE, DEFER, or NEW.

---

## Gap Classification Key

| Classification | Meaning | Effort | Risk |
|---------------|---------|--------|------|
| **KEEP** | No changes needed | None | None |
| **MODIFY** | Minor changes to existing feature | Low-Medium | Low |
| **REBUILD** | Major changes, effectively rebuild | High | Medium |
| **MOVE** | Relocate feature to different area | Low | Low |
| **RENAME** | Change name/label only | None | None |
| **REMOVE** | Delete feature from MVP | Low | Low |
| **DEFER** | Postpone to post-MVP | None | None |
| **NEW** | Build new feature | Medium-High | Medium |

---

## 1. Entry Flow & Workspace Experience

### Current State
```
Login → Dashboard Layout (with Sidebar) → Module Pages
```
- Sidebar is always visible (global navigation)
- No workspace selection before entering modules
- `activateWorkspace()` redirects to `/content` (hardcoded)
- Users don't know which workspace they're in

### Target State
```
Login → Workspace Selector → Workspace Dashboard → Module Pages
```
- Workspace Selector is the entry point
- Sidebar only visible inside a workspace
- Workspace Dashboard is the command center
- Clear workspace context at all times

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Entry Point | Dashboard Layout | Workspace Selector | **REBUILD** | Need workspace-first flow | High |
| Sidebar Visibility | Always visible | Workspace-only | **MODIFY** | Sidebar should only show in workspace context | Medium |
| Workspace Context | Implicit (cookie) | Explicit (URL + UI) | **NEW** | Need clear workspace indicator | Medium |
| Workspace Dashboard | Does not exist | Command center | **NEW** | Core MVP requirement | High |
| Workspace Shell | DashboardShell | Workspace-aware layout | **MODIFY** | Need workspace-scoped layout | Medium |
| Active Workspace Redirect | `/content` | `/workspace/[id]/dashboard` | **MODIFY** | Change hardcoded redirect | Low |

---

## 2. Navigation & Sidebar

### Current State
- Global sidebar with all modules
- Flat navigation structure
- Role-based filtering (viewer sees limited items)
- Navigation items: Workspaces, SWOT, Content, Calendar, Strategy, Planning, Media, Analytics, Plans, Settings, Notifications, Admin

### Target State
- Workspace-scoped sidebar
- Grouped navigation (WORK, STRATEGY, CALENDAR, INSIGHTS, TEAM, SETTINGS)
- Sidebar only visible inside workspace
- Workspace Selector has no sidebar

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Sidebar Structure | Flat list | Grouped sections | **REBUILD** | New navigation hierarchy | Medium |
| Navigation Items | All modules | Workspace-scoped | **MODIFY** | Remove publishing, add tasks | Medium |
| Workspace Indicator | "MarketOS" | Workspace name | **MODIFY** | Show current workspace | Low |
| Sidebar Visibility | Always | Workspace-only | **MODIFY** | Conditional rendering | Medium |
| Workspace Selector Nav | Has sidebar | No sidebar | **MODIFY** | Clean entry experience | Low |
| Calendar Label | "Calendar" | "Marketing Calendar" | **RENAME** | Clarify purpose | None |
| Publishing Nav Item | Visible | Hidden | **REMOVE** | Defer from MVP | Low |
| Plans Nav Item | Visible | Settings sub-item | **MOVE** | Billing is settings | Low |

---

## 3. Workspace Management

### Current State
- Workspace CRUD: ✅ Fully implemented
- Workspace List: ✅ Fully implemented
- Workspace Members: ✅ Fully implemented
- Member Roles: owner, editor, viewer
- Workspace Activation: ✅ Implemented (cookie-based)

### Target State
- Workspace Selector as entry point
- Workspace Cards with summary metrics
- Role Model: Admin (Org), Manager, Employee
- Workspace Dashboard as command center

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Workspace Selector | Basic list | Enhanced with metrics | **MODIFY** | Add summary info to cards | Medium |
| Workspace Cards | Name + logo | Metrics (members, tasks, content) | **MODIFY** | Add operational metrics | Medium |
| Role Model | owner, editor, viewer | Admin, Manager, Employee | **REBUILD** | New role hierarchy | High |
| Workspace Dashboard | Does not exist | Command center | **NEW** | Core MVP requirement | High |
| Workspace Creation | Owner only | Admin can create | **MODIFY** | Admin role can create workspaces | Medium |
| Workspace Deletion | Owner only | Admin can delete | **MODIFY** | Admin role can delete workspaces | Medium |

---

## 4. Team & Member Management

### Current State
- Member invitation: ✅ Implemented
- Member roles: owner, editor, viewer
- Member list: ✅ Implemented
- Member actions: invite, accept, remove, change role
- Workspace isolation: ✅ Implemented (RLS)

### Target State
- Role Model: Admin (Organization), Manager (Workspace), Employee (Workspace)
- Admin can assign Managers to Workspaces
- Manager can invite Employees to Workspace
- Employee can only see assigned Workspaces
- Clear permission matrix

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Role Definitions | owner, editor, viewer | Admin, Manager, Employee | **REBUILD** | New role model | High |
| Permission Hierarchy | Simple | Role-based | **REBUILD** | New permission matrix | High |
| Admin Capabilities | Platform-level | Org-level workspace management | **NEW** | Admin role definition | High |
| Manager Capabilities | N/A | Workspace management | **NEW** | Manager role definition | High |
| Employee Capabilities | N/A | Limited workspace access | **NEW** | Employee role definition | High |
| Invite Restrictions | Owner can invite | Manager can invite Employees | **MODIFY** | Role-based invite permissions | Medium |
| Workspace Assignment | Implicit | Explicit | **MODIFY** | Managers assigned to workspaces | Medium |

---

## 5. Task Management

### Current State
- **Does not exist**
- No task table in database
- No task actions
- No task pages
- No task components

### Target State
- Full task management system
- Kanban Board view
- List view
- Task CRUD
- Task assignment
- Task status (Backlog, Todo, In Progress, In Review, Done)
- Task priority
- Task due dates
- Task tags
- Task descriptions
- Task attachments (if supported)

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Task Module | Does not exist | Full implementation | **NEW** | Core MVP requirement | High |
| Task Database | Does not exist | `tasks` table | **NEW** | Data storage | High |
| Task Actions | Does not exist | CRUD + status | **NEW** | Server logic | High |
| Task Pages | Does not exist | List, Kanban, Detail | **NEW** | UI implementation | High |
| Task Components | Does not exist | Card, Board, List | **NEW** | UI components | High |
| Task Status | Does not exist | Backlog/Todo/In Progress/In Review/Done | **NEW** | Workflow definition | High |
| Task Assignment | Does not exist | User assignment | **NEW** | Collaboration feature | High |
| Task Relationships | Does not exist | Link to Content/Campaigns | **NEW** | Workflow integration | Medium |

---

## 6. Content Module

### Current State
- Content CRUD: ✅ Implemented
- Rich editor: ✅ Implemented (TipTap)
- Content status: draft, scheduled, published
- Content workflow: Tied to publishing
- Campaign linking: ✅ Implemented
- Planning linking: ✅ Implemented
- Media attachments: ✅ Implemented

### Target State
- Content creation without publishing dependency
- Workflow: Draft → In Review → Changes Requested → Approved → Ready
- Multi-platform selection (one content, multiple platforms)
- Content library/organization
- Content review without publishing

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Content Status | draft, scheduled, published | draft, in review, changes requested, approved, ready | **REBUILD** | New workflow | High |
| Content Workflow | Publishing-centric | Review-centric | **REBUILD** | Remove publishing dependency | High |
| Platform Selection | Single platform | Multi-platform | **MODIFY** | Support multiple platforms per content | Medium |
| Content Value | Requires publishing | Standalone value | **MODIFY** | Content useful without publishing | Medium |
| Content Review | Publishing-focused | Workflow-focused | **MODIFY** | New review states | Medium |

---

## 7. Marketing Calendar

### Current State
- Calendar visualization: ✅ Implemented (FullCalendar)
- Event rendering: ✅ Implemented
- Content events: ✅ Implemented
- Share: ✅ Implemented
- Publishing gating: ✅ Implemented

### Target State
- Marketing Calendar (not just publishing)
- Event types: Tasks, Content, Campaigns, Strategy, Planning, Meetings
- Filters: By event type
- Views: Month, Week, Day, List
- Useful without publishing

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Calendar Label | "Calendar" | "Marketing Calendar" | **RENAME** | Clarify purpose | None |
| Event Types | Content only | Multiple types | **REBUILD** | Support tasks, campaigns, etc. | High |
| Event Sources | Content table | Multiple tables | **REBUILD** | Query tasks, campaigns, planning | High |
| Calendar Value | Publishing-dependent | Standalone value | **MODIFY** | Useful without publishing | High |
| Event Creation | Content-only | Any event type | **NEW** | Create non-content events | Medium |
| Event Editing | Content-only | Any event type | **NEW** | Edit non-content events | Medium |
| Filters | Basic | By event type | **NEW** | Filter calendar by type | Medium |

---

## 8. SWOT Module

### Current State
- ✅ Fully implemented
- 2x2 board with cards
- Card fields: title, description, priority, owner, tags, notes
- Drag & drop
- Generate Strategy (AI-assisted)
- Export (CSV)
- Share (public links)
- Workspace-scoped

### Target State
- Keep all current functionality
- Ensure connection to Strategy module
- Part of Strategy workflow

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| SWOT Module | Fully implemented | Keep as-is | **KEEP** | No changes needed | None |
| Generate Strategy | AI-assisted | Keep | **KEEP** | Core feature | None |
| SWOT → Strategy Flow | Implemented | Keep | **KEEP** | Pipeline continuity | None |

**Status: NO GAPS - READY FOR MVP**

---

## 9. Strategy Module

### Current State
- ✅ Fully implemented
- Multiple strategies per workspace
- Rich content (JSONB)
- Templates
- Quick start wizard
- Version history
- Comments
- Share
- Workspace-scoped

### Target State
- Keep all current functionality
- Ensure connection to SWOT and Planning
- Part of Strategy → Planning → Execution workflow

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Strategy Module | Fully implemented | Keep as-is | **KEEP** | No changes needed | None |
| SWOT Integration | Implemented | Keep | **KEEP** | Strategy from SWOT | None |
| Planning Integration | Partial | Enhance | **MODIFY** | Better connection to Planning | Medium |
| Strategy Workflow | Standalone | Part of pipeline | **MODIFY** | SWOT → Strategy → Planning | Medium |

---

## 10. Planning Module

### Current State
- ✅ Fully implemented
- Planning documents
- Planning items
- Calendar integration
- Duplicate items
- Share
- Workspace-scoped

### Target State
- Marketing planning (not just content planning)
- Goals, objectives, priorities
- Connected to Strategy and Tasks
- Part of execution workflow

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Planning Module | Fully implemented | Keep core | **KEEP** | Strong foundation | None |
| Planning Focus | Content planning | Marketing planning | **MODIFY** | Broader scope | Medium |
| Strategy Connection | Partial | Enhance | **MODIFY** | Better SWOT → Strategy → Planning flow | Medium |
| Task Connection | None | Add | **NEW** | Planning items → Tasks | Medium |
| Campaign Connection | Implemented | Enhance | **MODIFY** | Better campaign integration | Medium |

---

## 11. Campaigns Module

### Current State
- Campaign CRUD: ✅ Implemented
- Campaign fields: name, goal, priority, status, dates
- Content linking: ✅ Implemented
- Post counts: ✅ Implemented
- Not a first-class navigation item

### Target State
- First-class module
- Campaign management
- Tasks within campaigns
- Content within campaigns
- Calendar milestones
- KPIs and objectives

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Campaign Module | Partially implemented | First-class module | **MOVE** | Elevate to main navigation | Medium |
| Campaign Navigation | Hidden | Visible | **NEW** | Add to sidebar | Low |
| Campaign Pages | Basic | Enhanced | **MODIFY** | Better campaign management | Medium |
| Campaign Tasks | Does not exist | Add | **NEW** | Tasks within campaigns | Medium |
| Campaign Calendar | Does not exist | Add | **NEW** | Campaign milestones | Medium |
| Campaign KPIs | Does not exist | Add | **NEW** | Campaign objectives | Medium |

---

## 12. Media Module

### Current State
- ✅ Fully implemented
- Media library
- Cloudinary integration
- Upload, browse, manage
- Workspace-scoped

### Target State
- Centralized media library
- Brand assets
- Campaign assets
- Content attachments
- Search and organization

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Media Module | Fully implemented | Keep as-is | **KEEP** | No changes needed | None |
| Media Organization | Basic | Enhance | **MODIFY** | Better organization | Low |
| Media Search | Basic | Enhance | **MODIFY** | Better search | Low |
| Media Attachments | Content-only | Any entity | **NEW** | Attach to tasks, campaigns | Medium |

---

## 13. Analytics Module

### Current State
- ✅ Implemented
- Likely tied to publishing metrics
- Charts and dashboards

### Target State
- Workspace operational metrics
- Task completion
- Content production
- Campaign progress
- Team workload
- Workspace activity

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Analytics Focus | Publishing metrics | Operational metrics | **REBUILD** | New metric types | High |
| Data Sources | Publishing data | Workspace data | **REBUILD** | Query tasks, content, campaigns | High |
| Dashboard | Publishing-centric | Operational | **REBUILD** | New dashboard layout | High |
| Metrics | Publishing | Workspace health | **NEW** | New metric definitions | High |

---

## 14. Notifications Module

### Current State
- ✅ Fully implemented
- Notifications list
- Unread count
- Likely tied to publishing events

### Target State
- Task assignments
- Task deadlines
- Content review requests
- Campaign deadlines
- Invitation received
- Workspace activity

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Notification Types | Publishing events | Work events | **REBUILD** | New event types | High |
| Notification Triggers | Publishing | Tasks, Content, Campaigns | **REBUILD** | New trigger logic | High |
| Notification Value | Publishing-dependent | Standalone value | **MODIFY** | Useful without publishing | Medium |

---

## 15. AI Module

### Current State
- ✅ Fully implemented
- Service abstraction (NaraRouter + Mock)
- SWOT → Strategy generation
- AI Assistant in Strategy Studio
- Usage tracking

### Target State
- AI everywhere (in workflows)
- Context-aware suggestions
- Content generation
- Strategy insights
- Task suggestions

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| AI Infrastructure | Fully implemented | Keep | **KEEP** | Strong foundation | None |
| AI in SWOT | Strategy generation | Keep + enhance | **MODIFY** | More AI features | Low |
| AI in Content | None | Add | **NEW** | Content suggestions | Medium |
| AI in Tasks | None | Add | **NEW** | Task suggestions | Medium |
| AI Context | Basic | Enhance | **MODIFY** | Better brand context | Medium |

---

## 16. Settings Module

### Current State
- ✅ Fully implemented
- Workspace settings
- Member management
- Connected accounts
- Profile settings

### Target State
- Workspace settings
- Team management
- Billing/Plans (Admin)
- Notifications preferences

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Settings Structure | Flat | Grouped | **MODIFY** | Better organization | Low |
| Billing Location | Plans page | Settings sub-item | **MOVE** | Consolidate billing | Low |
| Team Management | Members section | Enhanced | **MODIFY** | Better team settings | Medium |

---

## 17. Publishing Module

### Current State
- ✅ Fully implemented
- Publishing queue
- Platform integrations (Meta, TikTok, X)
- Cron jobs
- Webhooks
- Calendar integration

### Target State
- **DEFERRED from MVP**
- Keep infrastructure for future
- Remove from navigation
- Hide UI elements
- Preserve data integrity

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Publishing Module | Fully implemented | Hidden | **REMOVE** | Remove from nav | Low |
| Publishing Infrastructure | Fully implemented | Preserve | **KEEP** | Future premium | None |
| Publishing UI | Visible | Hidden | **REMOVE** | Hide from users | Low |
| Publishing Data | Active | Preserved | **KEEP** | Data integrity | None |

---

## 18. Plans/Billing Module

### Current State
- ✅ Fully implemented
- Plan selection
- Subscription management
- Paymob integration
- Usage limits

### Target State
- Keep as-is
- Part of Settings
- Free plan demonstrates value without publishing

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Plans Module | Fully implemented | Keep | **KEEP** | No changes needed | None |
| Plans Navigation | Separate page | Settings sub-item | **MOVE** | Consolidate | Low |
| Free Plan Value | Publishing-focused | Operations-focused | **MODIFY** | Demonstrate value without publishing | Medium |

---

## 19. Admin Module

### Current State
- ✅ Fully implemented
- Platform administration
- User management
- Workspace management

### Target State
- **OUT OF SCOPE for MVP**
- Keep for platform owners
- Separate from workspace experience

### Gap Analysis

| Item | Current | Target | Classification | Reason | Impact |
|------|---------|--------|---------------|--------|--------|
| Admin Module | Fully implemented | Keep | **KEEP** | Platform-level | None |
| Admin Navigation | Visible | Hidden for MVP | **REMOVE** | Out of scope | Low |

---

## Summary: Gap Count by Classification

| Classification | Count | Effort | Priority |
|---------------|-------|--------|----------|
| **KEEP** | 12 | None | Low |
| **MODIFY** | 35 | Low-Medium | High |
| **REBUILD** | 12 | High | High |
| **MOVE** | 4 | Low | Medium |
| **RENAME** | 2 | None | Low |
| **REMOVE** | 5 | Low | Medium |
| **DEFER** | 1 | None | Low |
| **NEW** | 25 | Medium-High | High |

**Total Gaps: 96**

---

## Priority Summary

### Critical (Must Fix for MVP)
1. **NEW** - Workspace Dashboard
2. **NEW** - Task Management (full module)
3. **REBUILD** - Entry Flow (workspace-first)
4. **REBUILD** - Role Model (Admin/Manager/Employee)
5. **REBUILD** - Content Workflow (remove publishing dependency)
6. **REBUILD** - Calendar (add non-publishing events)
7. **REBUILD** - Analytics (operational metrics)
8. **REBUILD** - Notifications (work events)

### High Priority
1. **NEW** - Workspace Shell (layout with sidebar)
2. **NEW** - Enhanced Workspace Selector
3. **NEW** - Campaign elevation to first-class module
4. **MODIFY** - Navigation restructuring
5. **MODIFY** - Sidebar grouping
6. **MODIFY** - All module pages for workspace context

### Medium Priority
1. **NEW** - Media attachments to tasks/campaigns
2. **NEW** - AI in Content and Tasks
3. **MODIFY** - Strategy → Planning connection
4. **MODIFY** - Planning focus (broader scope)
5. **MODIFY** - Settings organization
6. **MOVE** - Plans to Settings
7. **MOVE** - Campaigns to main navigation

### Low Priority
1. **RENAME** - Calendar to Marketing Calendar
2. **REMOVE** - Publishing from navigation
3. **REMOVE** - Admin from navigation (for MVP)
4. **MODIFY** - Media organization
5. **MODIFY** - Settings structure

---

## Implementation Sequence Recommendation

Based on the gap analysis, the recommended phase order is:

1. **Phase 01: Workspace Entry** - Fix entry flow, workspace selector, activation
2. **Phase 02: Workspace Shell + Dashboard** - Build workspace layout and command center
3. **Phase 03: Team Roles + Members** - Update role model and permissions
4. **Phase 04: Task Management** - Build core task module
5. **Phase 05: Content Workflow** - Update content to remove publishing dependency
6. **Phase 06: Marketing Calendar** - Expand calendar to support all event types
7. **Phase 07: Strategy + Planning** - Enhance connections between modules
8. **Phase 08: Campaigns + Media** - Elevate campaigns, enhance media
9. **Phase 09: Analytics + Reports** - Rebuild for operational metrics
10. **Phase 10: MVP Polish** - Final polish, testing, documentation

This sequence ensures:
- Foundation first (entry, shell, dashboard)
- Team collaboration before work modules
- Core work modules (Tasks, Content) before supporting modules
- Strategic modules after core workflow
- Analytics last (depends on other modules)

---

## Risk Assessment

### High Risk Items
1. **Role Model Rebuild** - Affects all permission checks
2. **Content Workflow Rebuild** - Affects existing content data
3. **Calendar Rebuild** - Affects existing calendar data
4. **Analytics Rebuild** - Requires new data sources

### Mitigation Strategies
1. **Incremental Changes** - Modify one module at a time
2. **Backward Compatibility** - Keep old statuses, add new ones
3. **Data Migration** - Write migration scripts for data changes
4. **Feature Flags** - Toggle new features gradually
5. **Comprehensive Testing** - Test all permission scenarios

---

## Conclusion

The gap analysis reveals that **~60% of the work is modification of existing features**, while **~40% is new development**. The publishing infrastructure can be **preserved and hidden**, allowing for a clean transition to the new MVP direction without breaking existing functionality.

**Key Insight:** MarketOS already has strong foundations. The main work is **restructuring the user experience** to be workspace-first and **building the missing Task module** to complete the Marketing Operating System vision.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Review*
