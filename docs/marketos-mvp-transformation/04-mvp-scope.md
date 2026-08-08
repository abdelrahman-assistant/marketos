# MarketOS MVP Transformation - MVP Scope

---

## Overview

This document defines the **exact scope** of the MarketOS MVP after transformation. It specifies what is **INCLUDED** in the MVP, what is **EXCLUDED** (deferred), and the boundaries of each module.

---

## MVP Definition

> MarketOS MVP is a **Marketing Operating System** that enables agencies, freelancers, and marketing teams to manage client marketing operations from one organized workspace, **without requiring publishing or scheduling capabilities**.

---

## Included in MVP

### ✅ Core Platform

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| User Authentication | Login, logout, password reset | ✅ Keep | Existing Supabase auth |
| User Profile | Display name, avatar | ✅ Keep | Existing profiles |
| Organization Concept | Implicit (one admin, multiple workspaces) | ✅ Keep | No org table needed for MVP |

### ✅ Workspace Management

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Workspace CRUD | Create, read, update, delete, archive | ✅ Keep | Existing functionality |
| Workspace List | View all user workspaces | ✅ Keep | Existing WorkspaceManager |
| Workspace Selector | Entry point after login | ✅ **NEW** | Enhanced with metrics |
| Workspace Activation | Set active workspace | ✅ Modify | Redirect to dashboard |
| Workspace Settings | Name, logo, description | ✅ Keep | Existing settings |
| Workspace Isolation | RLS-based data scoping | ✅ Keep | Existing RLS policies |

### ✅ Team & Members

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Member Invitation | Email-based invites | ✅ Keep | Existing invite system |
| Member Roles | Admin, Manager, Employee | ✅ **NEW** | Replace owner/editor/viewer |
| Member List | View workspace members | ✅ Keep | Existing MemberList |
| Member Management | Add, remove, change role | ✅ Keep | Existing functionality |
| Invite Acceptance | Accept workspace invites | ✅ Keep | Existing accept-invite |
| Workspace Assignment | Assign managers to workspaces | ✅ **NEW** | Admin capability |

### ✅ Workspace Dashboard (NEW)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Dashboard Page | Workspace command center | ✅ **NEW** | `/workspace/[id]/dashboard` |
| Summary Metrics | Open tasks, overdue tasks, content drafts, etc. | ✅ **NEW** | Workspace health at a glance |
| Work Progress | Progress across modules | ✅ **NEW** | Visual indicators |
| Upcoming Work | Deadlines and milestones | ✅ **NEW** | From tasks, content, campaigns |
| Recent Activity | Activity feed | ✅ **NEW** | What's happening in workspace |

### ✅ Tasks (NEW - Core Module)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Task CRUD | Create, read, update, delete | ✅ **NEW** | Full implementation |
| Task List View | Table/list view of tasks | ✅ **NEW** | Filterable, sortable |
| Task Kanban View | Drag-and-drop board | ✅ **NEW** | Backlog, Todo, In Progress, In Review, Done |
| Task Status | Workflow states | ✅ **NEW** | backlog, todo, in_progress, in_review, done |
| Task Priority | Low, Medium, High | ✅ **NEW** | Visual indicators |
| Task Assignment | Assign to workspace members | ✅ **NEW** | User picker |
| Task Due Dates | Deadline tracking | ✅ **NEW** | Calendar integration |
| Task Descriptions | Rich text | ✅ **NEW** | TipTap editor |
| Task Tags | Categorization | ✅ **NEW** | Free-text tags |
| Task Relationships | Link to Content/Campaigns/Strategy | ✅ **NEW** | Optional connections |
| Task Search | Find tasks | ✅ **NEW** | By title, tags, assignee |
| Task Filters | Filter by status, priority, assignee | ✅ **NEW** | Quick filtering |

### ✅ Content (Modified)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Content CRUD | Create, read, update, delete | ✅ Keep | Existing functionality |
| Rich Text Editor | TipTap editor | ✅ Keep | Existing implementation |
| Content List | View all workspace content | ✅ Keep | Existing list view |
| Content Detail | Individual content view | ✅ Keep | Existing detail page |
| Content Workflow | Draft → In Review → Changes Requested → Approved → Ready | ✅ **MODIFY** | Remove publishing dependency |
| Multi-Platform | Select multiple platforms per content | ✅ **NEW** | Platform array field |
| Content Assignment | Assign to team members | ✅ **NEW** | User picker |
| Content Review | Review notes and approval | ✅ **NEW** | Workflow support |
| Content Library | Organize content | ✅ Keep | Existing organization |
| Media Attachments | Attach media to content | ✅ Keep | Existing media_urls |
| Campaign Linking | Link content to campaigns | ✅ Keep | Existing campaign_id |
| Content Duplicate | Copy content | ✅ Keep | Existing duplicate |
| Content Search | Find content | ✅ Keep | Existing search |

**Excluded from Content:**
- Scheduling (scheduled_at, publishing)
- Publishing status
- Platform-specific publishing fields

### ✅ Media Library

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Media Upload | Upload images, videos, documents | ✅ Keep | Existing Cloudinary integration |
| Media Library | Grid view of all media | ✅ Keep | Existing MediaPage |
| Media Organization | Folders/tags (future) | ❌ Defer | MVP: flat library |
| Media Search | Find media | ✅ Keep | Existing search |
| Media Attachments | Attach to content | ✅ Keep | Existing functionality |
| Media Preview | View media | ✅ Keep | Existing preview |
| Media Delete | Remove media | ✅ Keep | Existing delete |

### ✅ SWOT (Keep As-Is)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| SWOT Board | 2x2 visual board | ✅ Keep | Existing implementation |
| SWOT Cards | Title, description, priority, owner, tags, notes | ✅ Keep | All fields |
| Card CRUD | Create, read, update, delete | ✅ Keep | Full implementation |
| Drag & Drop | Reorder cards | ✅ Keep | Existing functionality |
| Card Move | Move between categories | ✅ Keep | Existing functionality |
| Generate Strategy | AI-assisted strategy creation | ✅ Keep | Existing AI integration |
| Export | CSV export | ✅ Keep | Existing export |
| Share | Public sharing | ✅ Keep | Existing share system |
| Insights Panel | Card counts, completion % | ✅ Keep | Existing panel |

### ✅ Strategy (Keep As-Is)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Strategy Documents | Multiple strategies per workspace | ✅ Keep | Existing implementation |
| Rich Content | JSONB document content | ✅ Keep | TipTap editor |
| Strategy CRUD | Create, read, update, delete | ✅ Keep | Full implementation |
| Strategy Templates | Pre-built templates | ✅ Keep | Existing templates |
| Quick Start | Guided creation | ✅ Keep | Existing quick-start |
| Wizard | Multi-step creation | ✅ Keep | Existing wizard |
| Version History | Document versions | ✅ Keep | Existing versioning |
| Comments | Threaded comments | ✅ Keep | Existing comments |
| Share | Public sharing | ✅ Keep | Existing share system |
| Status | Draft, published, archived | ✅ Keep | Existing status |

### ✅ Planning (Modified)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Planning Documents | Container for planning items | ✅ Keep | Existing documents |
| Planning Items | Individual planning entries | ✅ Keep | Existing items |
| Planning CRUD | Create, read, update, delete | ✅ Keep | Full implementation |
| Planning Fields | Week, date, platform, content_type, topic, goal, etc. | ✅ Keep | All existing fields |
| Duplicate Items | Copy planning items | ✅ Keep | Existing duplicate |
| Calendar Integration | Date-based queries | ✅ Keep | Existing integration |
| Share | Public sharing | ✅ Keep | Existing share system |
| Strategy Connection | Link to strategy | ✅ **MODIFY** | Better integration |
| Task Connection | Link to tasks | ✅ **NEW** | Planning → Tasks |

**Modified for MVP:**
- Planning is for **marketing planning**, not just content planning
- Planning items can connect to Tasks
- Planning feeds into execution workflow

### ✅ Marketing Calendar (NEW - Expanded)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Calendar Views | Month, Week, Day, List | ✅ Keep | Existing FullCalendar |
| Content Events | Scheduled content (keep for data) | ✅ Keep | Hide publishing UI |
| Task Events | Task deadlines | ✅ **NEW** | From tasks table |
| Campaign Events | Campaign milestones | ✅ **NEW** | From campaigns table |
| Strategy Events | Strategy milestones | ✅ **NEW** | From strategy table |
| Planning Events | Planning milestones | ✅ **NEW** | From planning_items table |
| Meeting Events | Manual meeting entries | ✅ **NEW** | User-created events |
| Event Types | Filter by type | ✅ **NEW** | Task/Content/Campaign/Strategy/Planning/Meeting |
| Event Creation | Create any event type | ✅ **NEW** | Unified creation |
| Event Editing | Edit any event type | ✅ **NEW** | Unified editing |
| Share | Public calendar sharing | ✅ Keep | Existing share system |

**Note:** Publishing-specific UI is hidden, but data remains for future use.

### ✅ Campaigns (Elevated)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Campaign CRUD | Create, read, update, delete | ✅ Keep | Existing functionality |
| Campaign Fields | Name, goal, priority, status, dates, description | ✅ Keep | All existing fields |
| Campaign List | View all workspace campaigns | ✅ Keep | Existing list |
| Campaign Detail | Individual campaign view | ✅ **NEW** | Enhanced detail page |
| Campaign Tasks | Tasks within campaigns | ✅ **NEW** | Task filtering by campaign |
| Campaign Content | Content within campaigns | ✅ Keep | Existing campaign_id link |
| Campaign KPIs | Key performance indicators | ✅ **NEW** | JSONB field |
| Campaign Calendar | Milestones in calendar | ✅ **NEW** | Automatic event creation |
| Campaign Status | Planning, Active, Completed, Archived | ✅ Keep | Existing status |

**Elevated for MVP:**
- Campaigns become a **first-class module** in navigation
- Campaigns have **dedicated pages**
- Campaigns connect to **Tasks and Content**

### ✅ Analytics (Rebuilt)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Analytics Dashboard | Workspace metrics overview | ✅ **REBUILD** | Operational metrics |
| Task Metrics | Open, overdue, completed, completion rate | ✅ **NEW** | From tasks table |
| Content Metrics | Drafts, in review, approved, production rate | ✅ **NEW** | From content table |
| Campaign Metrics | Active, completed, progress | ✅ **NEW** | From campaigns table |
| Team Metrics | Member count, workload distribution | ✅ **NEW** | From workspace_members |
| Activity Metrics | Recent activity, workspace health | ✅ **NEW** | From workspace_activity |
| Charts | Visual data representation | ✅ **NEW** | Task completion, content production |
| Filters | By date range, workspace | ✅ **NEW** | Time-based filtering |

**Rebuilt for MVP:**
- Analytics focuses on **operational metrics**, not publishing stats
- Data sourced from **workspace activities**, not external APIs

### ✅ Reports (NEW)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Workspace Health Report | Overall workspace status | ✅ **NEW** | Summary metrics |
| Task Completion Report | Task workflow efficiency | ✅ **NEW** | Completion rates, times |
| Content Production Report | Content pipeline health | ✅ **NEW** | Production metrics |
| Campaign Progress Report | Campaign status overview | ✅ **NEW** | Campaign KPIs |
| Report Format | In-app display | ✅ **NEW** | No PDF generation for MVP |
| Report Filters | By date range, workspace | ✅ **NEW** | Customizable reports |

### ✅ Notifications (Modified)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Notification List | View all notifications | ✅ Keep | Existing list |
| Notification Types | Task assigned, task due, content review, etc. | ✅ **REBUILD** | Work events |
| Notification Triggers | Workflow events | ✅ **REBUILD** | Task, content, campaign events |
| Unread Count | Badge indicator | ✅ Keep | Existing badge |
| Mark as Read | Clear notifications | ✅ Keep | Existing functionality |
| Real-time | Live updates | ✅ Keep | Supabase realtime |

**Modified for MVP:**
- Notifications focus on **work events**, not publishing events
- New notification types for **tasks, content, campaigns**

### ✅ Settings

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| Workspace Settings | Name, logo, description | ✅ Keep | Existing settings |
| Member Management | Invite, remove, change role | ✅ Keep | Existing members section |
| Billing | Plan selection, subscription | ✅ Keep | Existing plans page |
| Connected Accounts | Social platform accounts | ✅ Keep | Existing accounts section |
| Profile Settings | User profile | ✅ Keep | Existing profile |
| Notifications Settings | Preferences | ✅ **NEW** | User preferences |

### ✅ AI (Keep As-Is)

| Feature | Description | Status | Notes |
|---------|-------------|--------|-------|
| AI Service | NaraRouter + Mock fallback | ✅ Keep | Existing abstraction |
| SWOT → Strategy | Generate strategy from SWOT | ✅ Keep | Existing integration |
| AI Assistant | Strategy Studio assistant | ✅ Keep | Existing panel |
| AI Usage Tracking | Usage limits | ✅ Keep | Existing tracking |

**Future Enhancements (Post-MVP):**
- AI in Content creation
- AI in Task suggestions
- AI in Campaign planning

---

## Excluded from MVP (Deferred)

### ❌ Publishing & Scheduling

| Feature | Reason | Target |
|---------|--------|--------|
| Publishing Queue | Moving away from scheduling-centric model | POST-MVP / PREMIUM |
| Scheduled Publishing | Not core to new direction | POST-MVP / PREMIUM |
| Platform Publishing | Meta, TikTok, X integrations | POST-MVP / PREMIUM |
| Publishing Calendar | Keep data, hide UI | POST-MVP |
| Publishing Status | Remove from workflow | POST-MVP |
| Cron Jobs | Keep for future, disable for MVP | POST-MVP |
| Webhooks | Keep for future, disable for MVP | POST-MVP |
| Connected Accounts UI | Hide from navigation | POST-MVP |

**Note:** Publishing infrastructure (tables, code) is **preserved but hidden** for future premium features.

### ❌ Platform Owner Features

| Feature | Reason | Target |
|---------|--------|--------|
| Admin Dashboard | Out of scope for MVP | FUTURE |
| Platform Settings | Out of scope | FUTURE |
| User Management (Platform) | Out of scope | FUTURE |
| Organization Management | Enterprise feature | POST-MVP |

### ❌ Advanced Collaboration

| Feature | Reason | Target |
|---------|--------|--------|
| Comments System (Generic) | Use task-centric model instead | DEFER |
| Mentions System | Not core to MVP | DEFER |
| Chat / Internal Messaging | Not core to marketing operations | DEFER |
| @mentions in Content | Use assignment instead | DEFER |

### ❌ Advanced Features

| Feature | Reason | Target |
|---------|--------|--------|
| PDF Report Generation | Infrastructure overhead | POST-MVP |
| Bulk Operations | Nice-to-have, not critical | POST-MVP |
| Advanced Analytics (Social) | Requires external APIs | PREMIUM |
| Client Portal | Complex feature | POST-MVP |
| Version History (Generic) | SWOT/Strategy have it, others don't need | DEFER |
| Attachments (Generic) | Use media library instead | DEFER |
| AI Automation | Beyond suggestions | PREMIUM |
| Auto-Publishing | Publishing feature | POST-MVP / PREMIUM |

---

## MVP Boundaries

### What MarketOS MVP IS
✅ A Marketing Operating System for managing clients
✅ Workspace-first experience
✅ Task management for marketing work
✅ Content creation and review workflow
✅ Strategic planning (SWOT, Strategy, Planning)
✅ Campaign management
✅ Marketing calendar for deadlines and milestones
✅ Team collaboration (Admin → Manager → Employee)
✅ Operational analytics and reports
✅ AI-assisted strategy and content
✅ Single source of truth for client marketing

### What MarketOS MVP is NOT
❌ A social media scheduler (primarily)
❌ A generic project management tool
❌ A generic CRM
❌ A chat application
❌ A document editor (primarily)
❌ A publishing automation tool
❌ An enterprise platform (yet)

---

## Free Plan Value Proposition

The Free plan must demonstrate **clear value without publishing**:

### Free Plan Includes
✅ **1 Workspace** (enough for one client)
✅ **Unlimited Tasks** (core work management)
✅ **Unlimited Content** (creation and workflow)
✅ **Unlimited SWOT/Strategy/Planning** (strategic work)
✅ **Unlimited Media** (asset library)
✅ **2 Team Members** (Admin + 1 Manager/Employee)
✅ **Basic Analytics** (workspace metrics)
✅ **AI Suggestions** (limited daily usage)
✅ **Marketing Calendar** (all event types)
✅ **Campaigns** (basic management)

### Free Plan Limits
⚠️ **1 Workspace** (upgrade for more)
⚠️ **2 Team Members** (upgrade for more)
⚠️ **Limited AI Usage** (daily limit)
⚠️ **Basic Reports** (no advanced reports)
⚠️ **No Publishing** (premium feature)

### Why Free Plan Has Value
1. **Replace Google Docs/Sheets** - SWOT, Strategy, Planning in one place
2. **Replace Trello/Asana** - Task management for marketing work
3. **Replace Notion** - Rich documents with marketing context
4. **Replace WhatsApp** - Team collaboration through tasks
5. **Single Source of Truth** - Everything for a client in one workspace

---

## Premium Plan Value Proposition

### Premium Plan Adds
✅ **Unlimited Workspaces** (multiple clients)
✅ **Unlimited Team Members** (full team)
✅ **Unlimited AI Usage** (no daily limits)
✅ **Advanced Reports** (PDF, scheduled)
✅ **Publishing/Scheduling** (social media automation)
✅ **Advanced Analytics** (social platform data)
✅ **Client Portal** (client-facing access)
✅ **Bulk Operations** (batch actions)
✅ **Priority Support** (faster response)

---

## Success Criteria

### MVP is Complete When:

1. ✅ **Entry Flow:** Login → Workspace Selector → Workspace Dashboard works
2. ✅ **Workspace Context:** Users always know which workspace they're in
3. ✅ **Navigation:** Sidebar with grouped navigation works
4. ✅ **Tasks:** Full task management (Kanban + List) works
5. ✅ **Content:** Content workflow (without publishing) works
6. ✅ **Calendar:** Marketing calendar with all event types works
7. ✅ **Team:** Admin/Manager/Employee roles and permissions work
8. ✅ **SWOT → Strategy → Planning:** Pipeline works end-to-end
9. ✅ **Dashboard:** Workspace command center shows relevant metrics
10. ✅ **Analytics:** Operational metrics (not publishing) work
11. ✅ **Free Plan:** Demonstrates value without publishing
12. ✅ **All Tests Pass:** Unit, integration, E2E, permission, regression tests
13. ✅ **No Breaking Changes:** Existing functionality still works
14. ✅ **Performance:** All pages load in under 2 seconds
15. ✅ **Documentation:** Complete and accurate

---

## Scope Summary

| Category | Included | Excluded | Notes |
|----------|----------|----------|-------|
| **Platform** | Auth, Users, Profiles | Owner Dashboard | Keep existing |
| **Workspace** | CRUD, Selector, Dashboard, Settings | | New dashboard |
| **Team** | Members, Roles (Admin/Manager/Employee) | | New role model |
| **Tasks** | Full module (Kanban + List) | | NEW |
| **Content** | Creation, Workflow, Multi-platform | Publishing | Modified workflow |
| **Media** | Library, Upload, Attachments | Advanced DAM | Keep existing |
| **SWOT** | Full module | | Keep existing |
| **Strategy** | Full module | | Keep existing |
| **Planning** | Full module | | Modified connections |
| **Calendar** | Marketing Calendar, All event types | Publishing UI | Expanded |
| **Campaigns** | Full module, First-class | | Elevated |
| **Analytics** | Operational metrics | Social metrics | Rebuilt |
| **Reports** | Basic operational reports | PDF, Advanced | NEW |
| **Notifications** | Work events | Publishing events | Modified |
| **Settings** | Workspace, Billing, Profile | | Keep existing |
| **AI** | SWOT→Strategy, Assistant | Content/Task AI | Keep existing |
| **Publishing** | Infrastructure (hidden) | UI, Automation | Deferred |

**Total MVP Modules: 15**
**New Modules: 4** (Workspace Dashboard, Tasks, Marketing Calendar expansion, Reports)
**Modified Modules: 5** (Content, Planning, Calendar, Analytics, Notifications)
**Unchanged Modules: 6** (SWOT, Strategy, Media, Settings, AI, Team)

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Review*
