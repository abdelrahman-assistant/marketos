# MarketOS MVP Transformation - Target Product Architecture

---

## Overview

This document defines the **Target Product Architecture** for MarketOS after the MVP transformation. It describes the final state of the product, including navigation, data model, permissions, and module relationships.

---

## 1. Product Structure

### Organization Hierarchy

```
PLATFORM (MarketOS)
    ↓
ORGANIZATION (Customer/Agency)
    ↓
WORKSPACES (One per Client)
    ├── Workspace A (Client A)
    │   ├── Dashboard
    │   ├── Tasks
    │   ├── Content
    │   ├── Media
    │   ├── SWOT
    │   ├── Strategy
    │   ├── Planning
    │   ├── Marketing Calendar
    │   ├── Analytics
    │   ├── Reports
    │   └── Members
    │
    ├── Workspace B (Client B)
    │   └── ...
    │
    └── Workspace C (Client C)
        └── ...
    ↓
USERS (with Roles)
    ├── Admin (Organization Owner)
    │   └── Can: Manage workspaces, assign managers
    │
    ├── Manager (Workspace Leader)
    │   └── Can: Manage workspace, invite employees, create tasks
    │
    └── Employee (Team Member)
        └── Can: Work on assigned tasks, view workspace content
```

### Key Principles

1. **One Client = One Workspace**
2. **One Organization = Multiple Workspaces**
3. **Workspace Isolation** - Users cannot access workspaces they're not part of
4. **Role-Based Access** - Admin > Manager > Employee hierarchy
5. **No Context Switching** - Everything for a client in one workspace

---

## 2. User Journey

### Admin User Journey
```
Login
  ↓
Workspace Selector (See all organization workspaces)
  ↓
[Choose Workspace]
  ↓
Workspace Dashboard (Client A)
  ↓
  ├── Manage Workspace Settings
  ├── Assign Managers
  ├── View Workspace Health
  └── Access all workspace modules
  ↓
[Switch Workspace]
  ↓
Workspace Dashboard (Client B)
  ↓
... (repeat for each workspace)
```

### Manager User Journey
```
Login
  ↓
Workspace Selector (See assigned workspaces only)
  ↓
[Choose Workspace]
  ↓
Workspace Dashboard
  ↓
  ├── Create/Assign Tasks
  ├── Manage Content Workflow
  ├── Develop Strategy
  ├── Plan Campaigns
  ├── Invite Employees
  └── Track Progress
```

### Employee User Journey
```
Login
  ↓
Workspace Selector (See assigned workspaces only)
  ↓
[Choose Workspace]
  ↓
Workspace Dashboard
  ↓
  ├── View Assigned Tasks
  ├── Work on Content
  ├── View Strategy/Planning
  └── Update Task Status
```

---

## 3. Navigation Architecture

### Organization-Level (Before Workspace Selection)
**URL:** `/workspace`
**Layout:** No sidebar, focused workspace selection

**Pages:**
- `/workspace` - Workspace Selector (list all accessible workspaces)
- `/workspace/create` - Create New Workspace

**Components:**
- Workspace cards with summary metrics
- Search/filter workspaces
- Create workspace button

---

### Workspace-Level (After Workspace Selection)
**URL:** `/workspace/[id]/*`
**Layout:** Workspace shell with sidebar, header, main content

**Sidebar Navigation:**

```
MARKETOS (Workspace Name)
├── WORK
│   ├── Dashboard          /workspace/[id]/dashboard
│   ├── Tasks              /workspace/[id]/tasks
│   ├── Content            /workspace/[id]/content
│   └── Media              /workspace/[id]/media
│
├── STRATEGY
│   ├── SWOT               /workspace/[id]/swot
│   ├── Strategy           /workspace/[id]/strategy
│   └── Planning           /workspace/[id]/planning
│
├── CALENDAR
│   └── Marketing Calendar  /workspace/[id]/calendar
│
├── INSIGHTS
│   ├── Analytics          /workspace/[id]/analytics
│   └── Reports            /workspace/[id]/reports
│
├── TEAM
│   └── Members            /workspace/[id]/members
│
└── SETTINGS
    ├── Workspace Settings  /workspace/[id]/settings
    └── Billing             /workspace/[id]/settings/billing
```

**Header:**
- Workspace name
- Current user avatar
- Notifications badge
- Quick actions (create task, create content)

---

## 4. Module Architecture

### Module Hierarchy

```
Workspace
├── Dashboard (Command Center)
│   ├── Summary Metrics
│   ├── Work Progress
│   ├── Upcoming Work
│   └── Recent Activity
│
├── Tasks (Core Work Module)
│   ├── Kanban Board
│   │   ├── Backlog
│   │   ├── Todo
│   │   ├── In Progress
│   │   ├── In Review
│   │   └── Done
│   ├── List View
│   ├── Task Detail
│   └── Task Relationships (Content, Campaigns, Strategy)
│
├── Content (Creation & Workflow)
│   ├── Content List
│   ├── Content Editor (Rich Text)
│   ├── Content Workflow
│   │   ├── Draft
│   │   ├── In Review
│   │   ├── Changes Requested
│   │   ├── Approved
│   │   └── Ready
│   ├── Multi-Platform Selection
│   └── Content Library
│
├── Media (Asset Library)
│   ├── Media Grid
│   ├── Media Upload
│   ├── Media Organization
│   └── Media Search
│
├── SWOT (Strategic Analysis)
│   ├── 2x2 Board
│   │   ├── Strengths
│   │   ├── Weaknesses
│   │   ├── Opportunities
│   │   └── Threats
│   ├── SWOT Cards
│   │   ├── Title, Description
│   │   ├── Priority (Low, Medium, High)
│   │   ├── Owner (assigned user)
│   │   ├── Tags
│   │   └── Notes
│   ├── Drag & Drop
│   ├── Insights Panel
│   └── Generate Strategy (AI)
│
├── Strategy (Direction & Planning)
│   ├── Strategy Documents
│   ├── Rich Content Editor
│   ├── Templates
│   ├── Quick Start Wizard
│   ├── Version History
│   └── Comments
│
├── Planning (Marketing Roadmap)
│   ├── Planning Documents
│   ├── Planning Items
│   ├── Goals & Objectives
│   ├── Campaign Planning
│   └── Content Pillars
│
├── Marketing Calendar
│   ├── Event Types
│   │   ├── Task Deadlines
│   │   ├── Content Deadlines
│   │   ├── Campaign Milestones
│   │   ├── Strategy Milestones
│   │   ├── Planning Milestones
│   │   └── Meetings
│   ├── Views
│   │   ├── Month
│   │   ├── Week
│   │   ├── Day
│   │   └── List
│   └── Filters
│       ├── Tasks
│       ├── Content
│       ├── Campaigns
│       ├── Strategy
│       ├── Planning
│       └── Meetings
│
├── Analytics (Workspace Insights)
│   ├── Dashboard
│   │   ├── Task Metrics
│   │   ├── Content Metrics
│   │   ├── Campaign Metrics
│   │   └── Team Metrics
│   ├── Reports
│   │   ├── Workspace Health Report
│   │   ├── Task Completion Report
│   │   ├── Content Production Report
│   │   └── Campaign Progress Report
│   └── Activity Feed
│
├── Reports (Operational Reports)
│   └── Workspace Reports
│
├── Members (Team Management)
│   ├── Member List
│   ├── Invite Members
│   ├── Member Roles
│   ├── Assigned Work
│   └── Activity
│
└── Settings (Workspace Configuration)
    ├── Workspace Settings
    │   ├── Name, Logo, Description
    │   └── Default Settings
    └── Billing
        ├── Plan Selection
        ├── Subscription Management
        └── Usage Limits
```

---

## 5. Data Model

### Core Entities

```
Organization (Future - currently implicit)
├── id
├── name
├── owner_id (Admin user)
└── created_at

Workspace
├── id
├── name
├── organization_id (Future)
├── owner_id (Admin user)
├── logo_url
├── settings (JSONB)
├── created_at
├── updated_at
└── deleted_at

User
├── id (from auth.users)
├── email
├── display_name
├── avatar_url
└── metadata (JSONB)

Workspace Member
├── id
├── workspace_id
├── user_id
├── email
├── role (admin, manager, employee)
├── invite_token
├── invited_at
├── accepted_at
└── deleted_at

Task
├── id
├── workspace_id
├── title
├── description
├── status (backlog, todo, in_progress, in_review, done)
├── priority (low, medium, high)
├── due_date
├── assignee_id (user_id)
├── created_by
├── content_id (nullable)
├── campaign_id (nullable)
├── strategy_id (nullable)
├── planning_item_id (nullable)
├── tags (text[])
├── created_at
├── updated_at
└── deleted_at

Content
├── id
├── workspace_id
├── title
├── caption (rich text)
├── platforms (text[]) - Multi-platform support
├── status (draft, in_review, changes_requested, approved, ready)
├── campaign_id
├── media_urls (text[])
├── assigned_to (user_id)
├── review_notes
├── created_by
├── created_at
├── updated_at
└── deleted_at

Media
├── id
├── workspace_id
├── cloudinary_id
├── url
├── filename
├── mime_type
├── size_bytes
├── width
├── height
├── alt_text
├── tags (text[])
├── created_at
└── deleted_at

SWOT Card
├── id
├── workspace_id
├── category (strengths, weaknesses, opportunities, threats)
├── title
├── description
├── priority (low, medium, high)
├── owner_id (user_id)
├── tags (text[])
├── notes
├── order_num
├── created_by
├── created_at
├── updated_at
└── deleted_at

Strategy
├── id
├── workspace_id
├── title
├── content (JSONB - rich document)
├── status (draft, published, archived)
├── tags (text[])
├── emoji
├── cover_url
├── is_complete
├── created_by
├── created_by_name
├── created_at
├── updated_at
├── published_at
├── archived_at
└── deleted_at

Planning Document
├── id
├── workspace_id
├── name
├── brand
├── month
├── year
├── description
├── color
├── template
├── status (draft, published)
├── owner_name
├── created_at
├── updated_at
└── deleted_at

Planning Item
├── id
├── workspace_id
├── document_id
├── week
├── planned_date
├── platform
├── content_type
├── topic
├── goal
├── content_pillar
├── campaign
├── cta
├── status (planning, draft, writing, review, approved, scheduled, published)
├── notes
├── content_id
├── created_at
├── updated_at
└── deleted_at

Campaign
├── id
├── workspace_id
├── name
├── goal
├── priority
├── status (planning, active, completed, archived)
├── start_date
├── end_date
├── owner_id (user_id)
├── description
├── kpis (JSONB)
├── created_at
├── updated_at
└── deleted_at

Calendar Event (New - for non-content events)
├── id
├── workspace_id
├── event_type (task, content, campaign, strategy, planning, meeting)
├── event_id (reference to source entity)
├── title
├── start_date
├── end_date
├── all_day
├── description
├── color
├── created_at
└── deleted_at

Strategy Comment
├── id
├── strategy_id
├── user_id
├── parent_id
├── text
├── selection (JSONB)
├── resolved_at
└── created_at

Task Comment (Future - if needed)
├── id
├── task_id
├── user_id
├── text
└── created_at

Workspace Activity (For dashboard feed)
├── id
├── workspace_id
├── user_id
├── action_type
├── entity_type
├── entity_id
├── metadata (JSONB)
├── created_at
└── deleted_at
```

### Relationships

```
Workspace
├── has many Workspace Members
├── has many Tasks
├── has many Contents
├── has many Media
├── has many SWOT Cards
├── has many Strategies
├── has many Planning Documents
├── has many Planning Items
├── has many Campaigns
└── has many Calendar Events

User
├── belongs to many Workspaces (through Workspace Member)
├── has many Tasks (as assignee)
├── has many Contents (as assigned_to)
├── has many SWOT Cards (as owner)
└── has many Strategy Comments

Task
├── belongs to Workspace
├── belongs to User (assignee)
├── belongs to User (created_by)
├── belongs to Content (optional)
├── belongs to Campaign (optional)
├── belongs to Strategy (optional)
└── belongs to Planning Item (optional)

Content
├── belongs to Workspace
├── belongs to User (assigned_to)
├── belongs to User (created_by)
├── belongs to Campaign (optional)
└── has many Media (through media_urls)

Campaign
├── belongs to Workspace
├── belongs to User (owner)
├── has many Tasks
└── has many Contents

Strategy
├── belongs to Workspace
├── belongs to User (created_by)
└── has many Strategy Comments

Planning Document
├── belongs to Workspace
└── has many Planning Items

Planning Item
├── belongs to Workspace
├── belongs to Planning Document
└── belongs to Content (optional)

SWOT Card
└── belongs to Workspace
```

---

## 6. Permission Model

### Role Hierarchy

```
Admin (Organization Owner)
    ↓ (can do everything)
Manager (Workspace Leader)
    ↓ (can manage workspace)
Employee (Team Member)
    ↓ (can do assigned work)
```

### Permission Matrix

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| **Organization** | | | | |
| Create Workspace | ✅ | ❌ | ❌ | ❌ |
| Delete Workspace | ✅ | ❌ | ❌ | ❌ |
| Restore Workspace | ✅ | ❌ | ❌ | ❌ |
| Manage Organization | ✅ | ❌ | ❌ | ❌ |
| **Workspace** | | | | |
| Access Workspace | ✅ | ✅ (assigned) | ✅ (assigned) | ❌ |
| View Workspace | ✅ | ✅ | ✅ | ❌ |
| Edit Workspace Settings | ✅ | ✅ | ❌ | ❌ |
| Delete Workspace | ✅ | ❌ | ❌ | ❌ |
| **Members** | | | | |
| View Members | ✅ | ✅ | ❌ | ❌ |
| Invite Members | ✅ | ✅ (Employees only) | ❌ | ❌ |
| Remove Members | ✅ | ✅ (Employees only) | ❌ | ❌ |
| Change Member Role | ✅ | ❌ | ❌ | ❌ |
| Assign Managers | ✅ | ❌ | ❌ | ❌ |
| **Tasks** | | | | |
| View All Tasks | ✅ | ✅ | ❌ (assigned only) | ❌ |
| Create Task | ✅ | ✅ | ❌ | ❌ |
| Edit Task | ✅ | ✅ | ❌ (own tasks only) | ❌ |
| Delete Task | ✅ | ✅ | ❌ | ❌ |
| Assign Task | ✅ | ✅ | ❌ | ❌ |
| Update Task Status | ✅ | ✅ | ✅ (own tasks) | ❌ |
| **Content** | | | | |
| View All Content | ✅ | ✅ | ❌ (assigned only) | ❌ |
| Create Content | ✅ | ✅ | ❌ | ❌ |
| Edit Content | ✅ | ✅ | ✅ (assigned) | ❌ |
| Delete Content | ✅ | ✅ | ❌ | ❌ |
| Review Content | ✅ | ✅ | ✅ (assigned) | ❌ |
| Approve Content | ✅ | ✅ | ❌ | ❌ |
| **Media** | | | | |
| View Media | ✅ | ✅ | ✅ | ❌ |
| Upload Media | ✅ | ✅ | ✅ | ❌ |
| Delete Media | ✅ | ✅ | ❌ | ❌ |
| **SWOT** | | | | |
| View SWOT | ✅ | ✅ | ✅ | ❌ |
| Create/Edit SWOT | ✅ | ✅ | ❌ | ❌ |
| Delete SWOT | ✅ | ✅ | ❌ | ❌ |
| Generate Strategy | ✅ | ✅ | ❌ | ❌ |
| **Strategy** | | | | |
| View Strategy | ✅ | ✅ | ✅ | ❌ |
| Create/Edit Strategy | ✅ | ✅ | ❌ | ❌ |
| Delete Strategy | ✅ | ✅ | ❌ | ❌ |
| Comment on Strategy | ✅ | ✅ | ✅ | ❌ |
| **Planning** | | | | |
| View Planning | ✅ | ✅ | ✅ | ❌ |
| Create/Edit Planning | ✅ | ✅ | ❌ | ❌ |
| Delete Planning | ✅ | ✅ | ❌ | ❌ |
| **Calendar** | | | | |
| View Calendar | ✅ | ✅ | ✅ | ❌ |
| Create Calendar Events | ✅ | ✅ | ❌ | ❌ |
| Edit Calendar Events | ✅ | ✅ | ❌ | ❌ |
| **Analytics** | | | | |
| View Analytics | ✅ | ✅ | ❌ | ❌ |
| View Reports | ✅ | ✅ | ❌ | ❌ |
| **Settings** | | | | |
| View Settings | ✅ | ✅ | ❌ | ❌ |
| Edit Settings | ✅ | ✅ | ❌ | ❌ |
| Manage Billing | ✅ | ❌ | ❌ | ❌ |

### Permission Rules

1. **Workspace Isolation:** Users can only access workspaces they are members of
2. **Role Hierarchy:** Higher roles can do everything lower roles can do
3. **Ownership:** Users can always edit/delete their own work (within role limits)
4. **Assignment:** Users can only see assigned tasks/content (Employees)
5. **Admin Override:** Admin can do anything in their organization's workspaces

---

## 7. Workflow Architecture

### Core Workflows

#### 1. SWOT → Strategy → Planning → Execution
```
Workspace
  ↓
SWOT Analysis (2x2 board)
  ↓
Generate Strategy (AI-assisted)
  ↓
Strategy Document (rich content)
  ↓
Planning (marketing roadmap)
  ↓
  ├── Create Campaigns
  │     ↓
  │     Create Tasks
  │     ↓
  │     Assign to Employees
  │
  ├── Create Planning Items
  │     ↓
  │     Create Content
  │     ↓
  │     Review & Approve
  │
  └── Set Deadlines
        ↓
        Add to Marketing Calendar
```

#### 2. Task-Centric Workflow
```
Manager Creates Task
  ↓
Assign to Employee
  ↓
Employee Works on Task
  ↓
Task Status Updates (Todo → In Progress → In Review → Done)
  ↓
Task Linked to Content/Campaign/Strategy (optional)
  ↓
Task Deadline appears in Marketing Calendar
```

#### 3. Content Workflow
```
Create Content
  ↓
Select Platforms (multi-select)
  ↓
Assign to Reviewer
  ↓
Status: Draft → In Review
  ↓
Reviewer: Approve or Request Changes
  ↓
If Changes Requested: Back to Draft
  ↓
If Approved: Status → Approved → Ready
  ↓
Content appears in Content Library
  ↓
Content Deadline appears in Marketing Calendar
```

#### 4. Campaign Workflow
```
Create Campaign
  ↓
Define Goals, Dates, KPIs
  ↓
Create Tasks for Campaign
  ↓
Create Content for Campaign
  ↓
Assign Team Members
  ↓
Track Progress in Dashboard
  ↓
Campaign Milestones appear in Marketing Calendar
```

---

## 8. Integration Points

### Module Connections

| Source | Destination | Connection | Data Flow |
|--------|-------------|------------|-----------|
| SWOT | Strategy | Generate Strategy | SWOT cards → Strategy document |
| Strategy | Planning | Strategy context | Strategy goals → Planning items |
| Planning | Tasks | Planning items | Planning items → Tasks |
| Planning | Content | Content briefs | Planning items → Content |
| Tasks | Content | Task attachments | Tasks linked to Content |
| Tasks | Campaigns | Campaign tasks | Tasks linked to Campaigns |
| Tasks | Calendar | Deadlines | Task due dates → Calendar events |
| Content | Campaigns | Campaign content | Content linked to Campaigns |
| Content | Calendar | Deadlines | Content deadlines → Calendar events |
| Campaigns | Calendar | Milestones | Campaign dates → Calendar events |
| Strategy | Calendar | Milestones | Strategy deadlines → Calendar events |
| Planning | Calendar | Milestones | Planning dates → Calendar events |

### AI Integration Points

| Module | AI Feature | Input | Output |
|--------|------------|-------|--------|
| SWOT | Generate Strategy | SWOT cards | Strategy document |
| Strategy | AI Assistant | Context + prompt | Suggestions |
| Content | AI Writing | Content brief | Draft content |
| Content | AI Improve | Existing content | Improved content |
| Tasks | AI Suggestions | Task context | Suggested actions |

---

## 9. Technical Architecture

### Frontend

```
Next.js 16 (App Router)
├── src/app/
│   ├── (auth)/          # Authentication pages
│   ├── (dashboard)/     # Workspace-level pages (DEPRECATED - move to workspace/)
│   ├── workspace/       # NEW: Workspace-level pages
│   │   ├── [id]/        # Workspace ID
│   │   │   ├── page.tsx          # Dashboard
│   │   │   ├── tasks/
│   │   │   ├── content/
│   │   │   ├── media/
│   │   │   ├── swot/
│   │   │   ├── strategy/
│   │   │   ├── planning/
│   │   │   ├── calendar/
│   │   │   ├── analytics/
│   │   │   ├── reports/
│   │   │   ├── members/
│   │   │   └── settings/
│   │   └── page.tsx            # Workspace Selector
│   ├── share/            # Public sharing (keep)
│   └── api/              # API routes
├── src/components/
│   ├── workspace/        # NEW: Workspace-specific components
│   ├── tasks/           # NEW: Task components
│   ├── dashboard/       # NEW: Dashboard components
│   └── ...              # Existing components
└── src/lib/
    ├── actions/          # Server actions
    │   ├── workspace/     # NEW: Workspace actions
    │   ├── tasks/        # NEW: Task actions
    │   └── ...           # Existing actions
    └── ...               # Existing lib
```

### Backend

```
Supabase (PostgreSQL)
├── Tables (as defined in Data Model)
├── RLS Policies
│   ├── Workspace-level access control
│   └── Row-level permissions
├── Functions
│   └── user_has_workspace_access() (existing)
└── Realtime
    └── Workspace subscriptions

Next.js Server Actions
├── Workspace actions
├── Task actions
├── Content actions
├── Media actions
├── SWOT actions
├── Strategy actions
├── Planning actions
├── Calendar actions
├── Analytics actions
└── Member actions
```

### Authentication Flow

```
1. User logs in (Supabase Auth)
2. Check if user has any workspaces
3. If no workspaces: redirect to /workspace/create
4. If has workspaces: redirect to /workspace (Workspace Selector)
5. User selects workspace
6. Set active_workspace cookie
7. Redirect to /workspace/[id]/dashboard
8. Workspace Shell loads with sidebar
9. User can navigate workspace modules
```

---

## 10. Migration Strategy

### From Current to Target

#### Phase 1: Workspace Entry (Non-Breaking)
- Add new `/workspace` routes
- Keep existing `/dashboard/*` routes
- Gradually migrate users to new routes
- Use feature flags if needed

#### Phase 2: Workspace Shell (Non-Breaking)
- Create new workspace shell
- Keep existing dashboard layout
- Migrate one module at a time

#### Phase 3: Navigation Restructuring
- Update sidebar component
- Move modules to new routes
- Maintain backward compatibility with redirects

#### Phase 4: Role Model Update
- Add new roles to database
- Update permission checks
- Migrate existing users to new roles
- Maintain backward compatibility

#### Phase 5: New Modules (Additive)
- Add Task module
- Add Workspace Dashboard
- Add new Calendar event types
- No breaking changes to existing modules

### Data Migration

1. **No schema changes required** for existing tables
2. **New tables** (tasks, workspace_activity) - additive only
3. **Content status** - add new statuses, keep old ones for backward compatibility
4. **Role migration** - map existing roles to new roles:
   - `owner` → `admin` (for organization owners)
   - `editor` → `manager` (for workspace leaders)
   - `viewer` → `employee` (for team members)

### Backward Compatibility

1. **Old routes** - redirect to new routes
2. **Old statuses** - keep and map to new workflow
3. **Old roles** - keep and map to new permissions
4. **Publishing** - keep infrastructure, hide from UI

---

## 11. Final Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        MARKETOS PLATFORM                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │   Login      │───▶│ Workspace   │───▶│ Workspace   │      │
│  │   /login     │    │ Selector     │    │ Dashboard    │      │
│  └──────────────┘    │ /workspace    │    │ /workspace/  │      │
│                     └──────────────┘    │ [id]/dashboard│      │
│                                          └──────────┬───────┘      │
│                                                     │              │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    WORKSPACE SHELL                          │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │                    SIDEBAR                              │  │   │
│  │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │   │
│  │  │  │   WORK      │  │  STRATEGY   │  │  CALENDAR   │  │  │   │
│  │  │  │  ┌────────┐ │  │  ┌────────┐ │  │  ┌────────┐ │  │  │   │
│  │  │  │  │Dashboard│ │  │  │  SWOT  │ │  │  │Marketing│ │  │  │   │
│  │  │  │  │Tasks   │ │  │  │Strategy│ │  │  │Calendar │ │  │  │   │
│  │  │  │  │Content │ │  │  │Planning│ │  │  └────────┘ │  │  │   │
│  │  │  │  └────────┘ │  │  └────────┘ │  │              │  │  │   │
│  │  │  └─────────────┘  │  └─────────────┘  │  INSIGHTS    │  │  │   │
│  │  │                    │                    │  ┌────────┐ │  │   │
│  │  │  ┌─────────────┐  │  ┌─────────────┐  │  │Analytics│ │  │   │
│  │  │  │   MEDIA      │  │  │   TEAM      │  │  └────────┘ │  │   │
│  │  │  │  ┌────────┐ │  │  │  ┌────────┐ │  │  ┌────────┐ │  │   │
│  │  │  │  │  Media  │ │  │  │  │Members│ │  │  │ Reports│ │  │   │
│  │  │  │  └────────┘ │  │  │  └────────┘ │  │  └────────┘ │  │   │
│  │  │  └─────────────┘  │  └─────────────┘  └─────────────┘  │  │   │
│  │  │                                              SETTINGS       │  │   │
│  │  │  ┌────────────────────────────────────────────────────┐│  │   │
│  │  │  │  Workspace Settings  │  Billing  │  Notifications  ││  │   │
│  │  │  └────────────────────────────────────────────────────┘│  │   │
│  │  └──────────────────────────────────────────────────────────┘  │   │
│  │                                                                  │   │
│  │  ┌──────────────────────────────────────────────────────────┐  │   │
│  │  │                    MAIN CONTENT                           │  │   │
│  │  │  (Dashboard, Tasks, Content, SWOT, Strategy, Planning,      │  │   │
│  │  │   Calendar, Analytics, Reports, Members, Settings)          │  │   │
│  │  └──────────────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 12. Summary

The Target Product Architecture defines MarketOS as a **Marketing Operating System** with:

1. **Workspace-First Experience** - Users always work in a workspace context
2. **Clear Role Hierarchy** - Admin → Manager → Employee with appropriate permissions
3. **Module Organization** - Grouped navigation (WORK, STRATEGY, CALENDAR, INSIGHTS, TEAM, SETTINGS)
4. **Connected Workflows** - SWOT → Strategy → Planning → Execution (Tasks/Content/Campaigns)
5. **Comprehensive Data Model** - All entities workspace-scoped with proper relationships
6. **Task-Centric Collaboration** - Tasks as the primary work management and collaboration mechanism
7. **Marketing Calendar** - Unified view of all marketing deadlines and milestones
8. **Operational Analytics** - Workspace health metrics, not just publishing stats

This architecture **preserves all existing functionality** while **restructuring the user experience** to align with the new product direction.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Review*
