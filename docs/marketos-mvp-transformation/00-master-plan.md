# MarketOS MVP Transformation - Master Plan

---

## Product Transformation Summary

### Current MarketOS
MarketOS is currently a social media scheduling platform with publishing capabilities. The architecture centers around:
- Content creation and scheduling
- Calendar visualization of scheduled posts
- Publishing to social platforms (Meta, TikTok, X)
- Workspace-based organization

### New MarketOS
MarketOS is being repositioned as a **Marketing Operating System** for managing clients, teams, strategy, content operations, tasks, planning, campaigns, and insights from one workspace.

**Core Value Proposition:**
> Run client marketing operations from one organized workspace.

**Key Shift:**
- Publishing/scheduling is NO LONGER the primary value driver
- The workspace itself becomes the product
- All marketing work (strategy, planning, tasks, content, collaboration) happens inside one workspace
- Users should replace Google Docs, Sheets, Drive, Notion, Trello, and WhatsApp with MarketOS

---

## Product Positioning

> MarketOS is the Marketing Operating System for managing clients, teams, strategy, content operations, tasks, planning, campaigns, and insights from one workspace.

### What MarketOS Is NOT
- A social media scheduler (primarily)
- A generic project management tool
- A generic CRM
- A generic document editor
- A chat application

### What MarketOS IS
- A purpose-built marketing operations platform
- A client-centric workspace system
- A strategy-to-execution workflow engine
- A team collaboration hub for marketing work
- A single source of truth for client marketing

---

## Core User Journey

```
Login
  ↓
Workspace Selector (Organization-level)
  ↓
Open Workspace (Client-level)
  ↓
Workspace Dashboard (Command Center)
  ↓
  ├── Work
  │   ├── Tasks (Kanban/List)
  │   ├── Content (Creation/Review)
  │   └── Media (Library)
  │
  ├── Strategy
  │   ├── SWOT (Analysis)
  │   ├── Strategy (Documents)
  │   └── Planning (Roadmap)
  │
  ├── Calendar
  │   └── Marketing Calendar (Deadlines/Milestones)
  │
  ├── Insights
  │   ├── Analytics (Workspace metrics)
  │   └── Reports (Operational reports)
  │
  └── Team
      └── Members (Workspace team)
```

---

## Role Model

### Platform Owner (OUT OF SCOPE for this MVP)
- Owns the MarketOS platform itself
- Manages platform-level settings
- NOT included in this transformation plan

### Organization Admin
- Customer who owns an Organization/Agency account
- One Admin account owns one Organization
- Organization contains multiple Workspaces (one per client)
- Can create/delete/restore Workspaces
- Can manage Workspace settings
- Can assign Managers to Workspaces
- Can manage Organization-level team structure
- **Primary entry point: Workspace Selector**

### Manager
- Belongs to one or more explicitly assigned Workspaces
- Can access assigned Workspaces
- Can manage daily marketing operations
- Can create and assign Tasks to Employees
- Can manage Content workflow
- Can manage Strategy and Planning
- Can manage Campaigns
- Can use Marketing Calendar
- Can view Workspace Analytics
- Can invite Employees into the Workspace
- **CANNOT:** Create workspaces, manage billing, manage Organization, create other Managers

### Employee
- Belongs to assigned Workspace(s)
- Can view assigned work
- Can view Workspace content according to permissions
- Can work on assigned Tasks
- Can update Task status
- Can create/edit Content according to permission
- Can upload Media
- Can participate in execution workflows
- **Must NOT** automatically see Workspaces they are not assigned to

---

## Core Product Modules (MVP)

### Tier 1: Foundation (Must Have)
1. **Workspace Selector** - Entry point after login
2. **Workspace Dashboard** - Command center for each client
3. **Workspace Shell** - Sidebar, navigation, layout
4. **Team/Members** - Workspace-level collaboration

### Tier 2: Core Work Modules (Must Have)
5. **Tasks** - Work management (Kanban + List)
6. **Content** - Content creation and workflow (without publishing dependency)
7. **Marketing Calendar** - Deadlines, milestones, events (not just publishing)

### Tier 3: Strategic Modules (Must Have)
8. **SWOT** - Strategic analysis (already implemented)
9. **Strategy** - Strategy documents (already partially implemented)
10. **Planning** - Marketing planning (already partially implemented)

### Tier 4: Supporting Modules (Should Have)
11. **Campaigns** - Campaign management
12. **Media Library** - Centralized assets
13. **Analytics** - Workspace operational metrics
14. **Reports** - Operational reports

### Tier 5: Deferred (Future/Premium)
15. **Publishing/Scheduling** - Social media publishing
16. **Platform Owner Dashboard** - Platform administration
17. **Advanced Organization Management** - Multi-org, enterprise
18. **Advanced Analytics** - Social platform performance
19. **Client Portal** - Client-facing access
20. **Comments/Mentions** - Generic collaboration layer

---

## Navigation Model

### Organization-Level (Before Workspace Selection)
- Workspace Selector (login → workspace selection)
- Create New Workspace
- Search/Filter Workspaces

### Workspace-Level (After Workspace Selection)
**Sidebar Navigation:**

```
WORK
├── Dashboard
├── Tasks
├── Content
└── Media

STRATEGY
├── SWOT
├── Strategy
└── Planning

CALENDAR
└── Marketing Calendar

INSIGHTS
├── Analytics
└── Reports

TEAM
└── Members

SETTINGS
└── Workspace Settings
```

**Key Navigation Changes:**
- Sidebar only visible inside a Workspace
- Workspace Selector has NO sidebar
- Calendar renamed to "Marketing Calendar"
- Publishing removed from primary navigation
- Plans/Billing moved to Settings or Admin (future)

---

## Data Model Impact

### Current State
- Workspaces exist with owner_id
- Workspace members exist (editor/viewer roles)
- Content, Strategy, Planning, SWOT, Campaigns all scoped to workspace_id
- Publishing infrastructure deeply integrated

### Required Changes
1. **Workspace Activation:** Store active_workspace in cookie (already implemented)
2. **Navigation Context:** All pages must be workspace-aware
3. **Entry Flow:** Login → Workspace Selector → Workspace Dashboard
4. **Data Scoping:** All queries must respect workspace context
5. **Role System:** Enhance to support Admin/Manager/Employee model

### No Breaking Changes Principle
- Existing data model largely sufficient
- Publishing tables can remain (just not exposed in UI)
- Gradual migration from current state to target state

---

## Phase Dependency Graph

```
Phase 01: Workspace Entry
    ↓
Phase 02: Workspace Shell + Dashboard
    ↓
Phase 03: Team Roles + Members
    ↓
Phase 04: Task Management
    ↓
Phase 05: Content Workflow
    ↓
Phase 06: Marketing Calendar
    ↓
Phase 07: Strategy + Planning
    ↓
Phase 08: Campaigns + Media
    ↓
Phase 09: Analytics + Reports
    ↓
Phase 10: MVP Polish
```

**Dependencies:**
- Phase 01 must complete before Phase 02
- Phase 02 must complete before Phase 03
- Phase 03 must complete before Phase 04
- Phase 04 can run in parallel with Phase 05
- Phase 06 depends on Phase 04 and Phase 05
- Phase 07 depends on Phase 03 and Phase 06
- Phase 08 depends on Phase 04, 05, 06, 07
- Phase 09 depends on Phase 04, 05, 06, 07, 08
- Phase 10 is final polish

---

## Success Metrics

### User Experience Metrics
- [ ] User can create a Workspace in under 1 minute
- [ ] User can open a Workspace and understand its status within 10 seconds
- [ ] Admin can assign a Manager to a Workspace
- [ ] Manager can invite Employees to a Workspace
- [ ] Manager can create and assign Tasks
- [ ] Employee can see assigned Tasks
- [ ] Team can manage Content without publishing integration
- [ ] Calendar remains useful without scheduled posts
- [ ] SWOT can generate Strategy
- [ ] User can manage a client without relying on external planning documents

### Product Metrics
- [ ] Workspace isolation: Users cannot access other Workspaces
- [ ] Role permissions: Admin/Manager/Employee access controls work correctly
- [ ] Data integrity: All data properly scoped to Workspaces
- [ ] Navigation clarity: Users understand where they are and what they can do
- [ ] Performance: All pages load in under 2 seconds

### Business Metrics
- [ ] Free plan demonstrates core value without publishing
- [ ] Paid plan offers clear upgrades (more workspaces, more members, more features)
- [ ] Onboarding flow guides new users to first value within 5 minutes

---

## Final MVP Feature List

### ✅ Included in MVP
1. Workspace Selector (entry point)
2. Workspace Dashboard (command center)
3. Workspace-level Sidebar navigation
4. Team/Members management (Admin → Manager → Employee)
5. Task management (Kanban + List views)
6. Content creation and workflow (Draft → Review → Approved)
7. Marketing Calendar (deadlines, milestones, events)
8. SWOT analysis (2x2 board with cards)
9. Strategy documents (rich content)
10. Planning (marketing roadmap)
11. Campaigns management
12. Media Library (workspace-scoped)
13. Workspace Analytics (operational metrics)
14. Basic Reports (workspace health)
15. Notifications (task assignments, deadlines)

### ❌ Deferred (Future/Premium)
1. Publishing/Scheduling to social platforms
2. Platform Owner Dashboard
3. Advanced Organization Management
4. Advanced Analytics (social platform data)
5. Client Portal (client-facing access)
6. Comments/Mentions system
7. Chat/Internal messaging
8. PDF Report generation
9. Bulk operations
10. AI Automation (beyond suggestions)

---

## Deferred Feature List

| Feature | Category | Rationale | Target Phase |
|---------|----------|-----------|--------------|
| Publishing/Scheduling | Core | Moving away from scheduling-centric model | POST-MVP |
| Platform Owner Dashboard | Admin | Out of scope for current MVP | FUTURE |
| Advanced Organization | Admin | Enterprise feature, not MVP critical | POST-MVP |
| Advanced Analytics | Insights | Requires external platform APIs | PREMIUM |
| Client Portal | Collaboration | Complex feature, add after core workflow | POST-MVP |
| Comments/Mentions | Collaboration | Generic system, use Task-centric model instead | DEFER |
| Chat | Collaboration | Not core to marketing operations | DEFER |
| PDF Reports | Reports | Infrastructure overhead, use in-app reports first | POST-MVP |
| Bulk Operations | Productivity | Nice-to-have, not MVP critical | POST-MVP |
| AI Automation | AI | Beyond suggestions, requires more infrastructure | PREMIUM |

---

## Implementation Principles

### 1. No Feature Creep
Every proposed feature must answer:
- What problem does this solve?
- What user value does this provide?
- What product value does this provide?
- What is the implementation cost?
- Should this be in MVP?

### 2. Not a Generic Tool
MarketOS must NOT become:
- Trello clone
- Asana clone
- Notion clone
- Generic CRM
- Generic project manager

All features must support marketing operations for a specific Workspace.

### 3. Context is Everything
- Every feature must be workspace-scoped
- Every action must respect permissions
- Every view must show relevant context
- AI must understand current client/brand context

### 4. Progressive Enhancement
- Start with simplest working version
- Add complexity only when necessary
- Prefer existing patterns over new ones
- Maintain backward compatibility

### 5. Test Everything
- Unit tests for logic
- Integration tests for systems
- E2E tests for user flows
- Permission tests for all roles
- Workspace isolation tests
- Edge case tests
- Regression tests

---

## Definition of MVP Complete

The MVP is considered **COMPLETE** when:

1. ✅ All 10 phases are implemented and tested
2. ✅ All acceptance criteria in each phase pass
3. ✅ All existing functionality remains working
4. ✅ Workspace isolation is verified
5. ✅ Permissions work correctly for all roles
6. ✅ All UX states are handled (loading, empty, error, success)
7. ✅ Performance targets are met
8. ✅ Documentation is complete
9. ✅ User can manage a client's marketing operation without leaving MarketOS
10. ✅ Free plan demonstrates clear value without publishing

---

## Next Steps

1. Review and approve this Master Plan
2. Begin Phase 01: Workspace Entry implementation
3. Test Phase 01 thoroughly
4. Proceed to Phase 02 only after Phase 01 acceptance
5. Continue phase-by-phase until MVP Complete

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Review*
