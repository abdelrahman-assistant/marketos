# Phase 02 — Workspace Shell + Dashboard — Implementation Plan

---

## Frontend Changes

### Routes
| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]` | Workspace Shell | `src/app/(dashboard)/workspace/[id]/layout.tsx` | NEW |
| `/workspace/[id]/dashboard` | Dashboard | `src/app/(dashboard)/workspace/[id]/page.tsx` | NEW |

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Workspace Shell | NEW | `src/app/(dashboard)/workspace/[id]/layout.tsx` | Wraps workspace pages |
| Workspace Dashboard | NEW | `src/app/(dashboard)/workspace/[id]/page.tsx` | Command center |

### Components
| Component | Change | File | Notes |
|-----------|--------|------|-------|
| WorkspaceShell | NEW | `src/components/workspace/WorkspaceShell.tsx` | Workspace layout |
| WorkspaceHeader | NEW | `src/components/workspace/WorkspaceHeader.tsx` | Header with workspace name |
| DashboardMetrics | NEW | `src/components/dashboard/DashboardMetrics.tsx` | Summary metrics |
| DashboardProgress | NEW | `src/components/dashboard/DashboardProgress.tsx` | Work progress |
| DashboardUpcoming | NEW | `src/components/dashboard/DashboardUpcoming.tsx` | Upcoming work |
| DashboardActivity | NEW | `src/components/dashboard/DashboardActivity.tsx` | Recent activity |
| Sidebar | MODIFY | `src/components/Sidebar.tsx` | Workspace-scoped navigation |
| DashboardShell | MODIFY | `src/components/DashboardShell.tsx` | Workspace context |

### Navigation
**New Sidebar Structure:**
```
MARKETOS (Workspace Name)
├── WORK
│   ├── Dashboard
│   ├── Tasks
│   ├── Content
│   └── Media
├── STRATEGY
│   ├── SWOT
│   ├── Strategy
│   └── Planning
├── CALENDAR
│   └── Marketing Calendar
├── INSIGHTS
│   ├── Analytics
│   └── Reports
├── TEAM
│   └── Members
└── SETTINGS
    ├── Workspace Settings
    └── Billing
```

### States
| State | Handling | Component |
|-------|----------|-----------|
| Loading dashboard | Show skeleton | DashboardMetrics |
| Empty workspace | Show onboarding | Dashboard |
| No tasks | Show placeholder | DashboardMetrics |
| No content | Show placeholder | DashboardMetrics |
| No campaigns | Show placeholder | DashboardMetrics |
| No activity | Show empty state | DashboardActivity |

---

## Backend Changes

### APIs
- **No new APIs** - Use existing actions

### Server Actions
| Action | Change | File | Notes |
|--------|--------|------|-------|
| `activateWorkspace` | Update redirect | `src/lib/actions/workspace.ts` | Redirect to `/workspace/[id]/dashboard` |
| `getWorkspaceDashboardData` | NEW | `src/lib/actions/dashboard.ts` | Fetch dashboard metrics |
| `getWorkspaceActivity` | NEW | `src/lib/actions/dashboard.ts` | Fetch recent activity |

### Services
- **No new services** - Use existing utilities

### Authorization
- **No changes** - Existing workspace access control is sufficient

### Validation
- **No changes** - Existing validation is sufficient

---

## Database Changes

### Existing Tables
- **workspaces** - No changes
- **content** - No changes
- **swot_cards** - No changes
- **strategy** - No changes
- **planning_items** - No changes

### New Tables
- **None** - No new tables for this phase

### Modified Tables
- **None** - No table modifications

### Migrations
- **None** - No database migrations needed

---

## Permissions

### Permission Matrix
| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Workspace Dashboard | ✅ | ✅ | ✅ | ❌ |
| View Workspace Shell | ✅ | ✅ | ✅ | ❌ |
| Navigate Workspace Modules | ✅ | ✅ | ✅ | ❌ |

**Note:** For Phase 02, we use the existing role model. Admin/Manager/Employee will be implemented in Phase 03.

---

## Data Flow

### Workspace Shell Rendering
```
User Action: Open workspace
  ↓
Frontend: /workspace/[id]/layout.tsx loads
  ↓
Server: Get active workspace from cookie
  ↓
Backend: Validate workspace access
  ↓
Frontend: Render WorkspaceShell with:
  - WorkspaceHeader (name, context)
  - Sidebar (workspace-scoped navigation)
  - Children (workspace page content)
  ↓
User sees: Workspace shell with sidebar and header
```

### Dashboard Data Fetching
```
User Action: Open workspace dashboard
  ↓
Frontend: /workspace/[id]/page.tsx loads
  ↓
Server Action: getWorkspaceDashboardData(workspaceId)
  ↓
Backend: Query multiple tables:
  - workspaces (name, settings)
  - workspace_members (count)
  - tasks (count by status) [placeholder: 0]
  - content (count by status)
  - campaigns (count)
  - swot_cards (count)
  - strategy (count)
  - planning_items (count)
  ↓
Backend: Calculate metrics:
  - open_tasks: 0 (placeholder)
  - overdue_tasks: 0 (placeholder)
  - completed_tasks: 0 (placeholder)
  - members: workspace_members count
  - content_drafts: content with status='draft'
  - content_review: content with status='in_review' (placeholder)
  - active_campaigns: campaigns with status='active'
  - upcoming_deadlines: tasks/campaigns with due dates
  ↓
Return: Dashboard metrics data
  ↓
Frontend: Render Dashboard with:
  - DashboardMetrics (summary numbers)
  - DashboardProgress (visual indicators)
  - DashboardUpcoming (deadlines)
  - DashboardActivity (recent events)
  ↓
User sees: Complete dashboard with workspace status
```

### Activity Feed Data Fetching
```
Server Action: getWorkspaceActivity(workspaceId)
  ↓
Backend: Query workspace_activity table (if exists)
  OR
Backend: Query multiple tables for recent changes:
  - tasks (created, updated)
  - content (created, updated)
  - campaigns (created, updated)
  - swot_cards (created, updated)
  - strategy (created, updated)
  - planning_items (created, updated)
  ↓
Backend: Sort by created_at/updated_at
  ↓
Backend: Limit to last 10-20 items
  ↓
Return: Activity feed data
  ↓
Frontend: Render DashboardActivity with:
  - Activity list
  - User avatars
  - Action descriptions
  - Timestamps
```

---

## Existing Code Reuse

### Components to Reuse
- `Card` - Existing UI component
- `Button` - Existing UI component
- `Input` - Existing UI component
- `Skeleton` - Existing loading component
- `EmptyState` - Existing empty state component
- `Sidebar` - Existing, modify for workspace context
- `DashboardShell` - Existing, modify for workspace context

### Utilities to Reuse
- `createClient` - Supabase client
- `requireUser` - User authentication
- `requireWorkspaceAccess` - Workspace access control
- `timeAgo` - Date formatting
- `cn` - Class name merging

### Styles to Reuse
- All existing CSS classes and design tokens
- No new styling needed

---

## Files Likely Affected

### Modified Files

1. **`src/app/(dashboard)/layout.tsx`**
   ```typescript
   // Update to handle workspace context
   // For non-workspace pages, use existing layout
   // For workspace pages, use workspace shell (Phase 02)
   // This might not need changes if we use separate routes
   ```

2. **`src/components/Sidebar.tsx`**
   ```typescript
   // Add workspace-scoped navigation
   // Add grouped navigation structure
   // Add workspace name to header
   // Remove Publishing from navigation
   // Rename Calendar to Marketing Calendar
   
   const workspaceNavItems = [
     // WORK group
     { href: '/workspace/[id]/dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'WORK' },
     { href: '/workspace/[id]/tasks', label: 'Tasks', icon: ClipboardList, group: 'WORK' },
     { href: '/workspace/[id]/content', label: 'Content', icon: PenSquare, group: 'WORK' },
     { href: '/workspace/[id]/media', label: 'Media', icon: Image, group: 'WORK' },
     // STRATEGY group
     { href: '/workspace/[id]/swot', label: 'SWOT', icon: Layers, group: 'STRATEGY' },
     { href: '/workspace/[id]/strategy', label: 'Strategy', icon: Target, group: 'STRATEGY' },
     { href: '/workspace/[id]/planning', label: 'Planning', icon: ClipboardList, group: 'STRATEGY' },
     // CALENDAR group
     { href: '/workspace/[id]/calendar', label: 'Marketing Calendar', icon: Calendar, group: 'CALENDAR' },
     // INSIGHTS group
     { href: '/workspace/[id]/analytics', label: 'Analytics', icon: BarChart3, group: 'INSIGHTS' },
     { href: '/workspace/[id]/reports', label: 'Reports', icon: FileText, group: 'INSIGHTS' },
     // TEAM group
     { href: '/workspace/[id]/members', label: 'Members', icon: Users, group: 'TEAM' },
     // SETTINGS group
     { href: '/workspace/[id]/settings', label: 'Workspace Settings', icon: Settings, group: 'SETTINGS' },
     { href: '/workspace/[id]/settings/billing', label: 'Billing', icon: CreditCard, group: 'SETTINGS' },
   ]
   
   // Group items by group
   const groupedNavItems = workspaceNavItems.reduce((acc, item) => {
     if (!acc[item.group]) acc[item.group] = []
     acc[item.group].push(item)
     return acc
   }, {} as Record<string, typeof workspaceNavItems>)
   ```

3. **`src/components/DashboardShell.tsx`**
   ```typescript
   // Update to handle workspace context
   // Add workspace header
   // Use workspace-scoped sidebar
   ```

4. **`src/lib/actions/workspace.ts`**
   ```typescript
   // Update activateWorkspace to redirect to dashboard
   export async function activateWorkspace(workspaceId: string) {
     // ... existing validation
     
     cookieStore.set('active_workspace', workspaceId, { ... })
     
     // NEW: Redirect to workspace dashboard
     redirect(`/workspace/${workspaceId}/dashboard`)
   }
   ```

### Files to Verify (No Changes Needed)
- `src/lib/supabase/server.ts` - Supabase client creation
- `src/lib/supabase/guards.ts` - Authentication guards
- `src/components/ui/` - UI components

---

## Files To Create

1. **`src/app/(dashboard)/workspace/[id]/layout.tsx`**
   ```typescript
   import { WorkspaceShell } from '@/components/workspace/WorkspaceShell'
   import { getActiveWorkspace } from '@/lib/actions/workspace'
   
   export default async function WorkspaceLayout({
     children,
     params,
   }: {
     children: React.ReactNode
     params: { id: string }
   }) {
     const workspace = await getActiveWorkspace(params.id)
     
     if (!workspace) {
       redirect('/workspace')
     }
     
     return (
       <WorkspaceShell workspace={workspace}>
         {children}
       </WorkspaceShell>
     )
   }
   ```

2. **`src/app/(dashboard)/workspace/[id]/page.tsx`**
   ```typescript
   import { Dashboard } from '@/components/dashboard/Dashboard'
   import { getWorkspaceDashboardData } from '@/lib/actions/dashboard'
   
   export default async function WorkspaceDashboardPage({
     params,
   }: {
     params: { id: string }
   }) {
     const dashboardData = await getWorkspaceDashboardData(params.id)
     
     return <Dashboard data={dashboardData} />
   }
   ```

3. **`src/components/workspace/WorkspaceShell.tsx`**
   ```typescript
   'use client'
   
   import { WorkspaceHeader } from './WorkspaceHeader'
   import { Sidebar } from '@/components/Sidebar'
   import type { Workspace } from '@/types'
   
   export function WorkspaceShell({
     workspace,
     children,
   }: {
     workspace: Workspace
     children: React.ReactNode
   }) {
     return (
       <div className="flex h-screen">
         <Sidebar workspaceName={workspace.name} />
         <div className="flex-1 flex flex-col overflow-hidden">
           <WorkspaceHeader workspace={workspace} />
           <main className="flex-1 overflow-auto p-6">
             {children}
           </main>
         </div>
       </div>
     )
   }
   ```

4. **`src/components/workspace/WorkspaceHeader.tsx`**
   ```typescript
   'use client'
   
   import { usePathname } from 'next/navigation'
   import { Button } from '@/components/ui/Button'
   import type { Workspace } from '@/types'
   
   interface WorkspaceHeaderProps {
     workspace: Workspace
   }
   
   export function WorkspaceHeader({ workspace }: WorkspaceHeaderProps) {
     const pathname = usePathname()
     
     // Extract page title from pathname
     const getPageTitle = () => {
       const path = pathname.split('/').pop()
       const titles: Record<string, string> = {
         dashboard: 'Dashboard',
         tasks: 'Tasks',
         content: 'Content',
         media: 'Media',
         swot: 'SWOT',
         strategy: 'Strategy',
         planning: 'Planning',
         calendar: 'Marketing Calendar',
         analytics: 'Analytics',
         reports: 'Reports',
         members: 'Members',
         settings: 'Settings',
       }
       return titles[path || ''] || 'Workspace'
     }
     
     return (
       <header className="flex items-center justify-between h-16 px-6 border-b border-border">
         <div className="flex items-center gap-4">
           <h1 className="text-lg font-semibold">{workspace.name}</h1>
           <span className="text-sm text-muted">/ {getPageTitle()}</span>
         </div>
         <div className="flex items-center gap-2">
           <Button variant="ghost" size="sm">
             Share
           </Button>
           <Button variant="ghost" size="sm">
             Settings
           </Button>
         </div>
       </header>
     )
   }
   ```

5. **`src/components/dashboard/Dashboard.tsx`**
   ```typescript
   import { DashboardMetrics } from './DashboardMetrics'
   import { DashboardProgress } from './DashboardProgress'
   import { DashboardUpcoming } from './DashboardUpcoming'
   import { DashboardActivity } from './DashboardActivity'
   import type { DashboardData } from '@/lib/actions/dashboard'
   
   interface DashboardProps {
     data: DashboardData
   }
   
   export function Dashboard({ data }: DashboardProps) {
     return (
       <div className="space-y-6">
         <h1 className="text-2xl font-bold">Dashboard</h1>
         
         {/* Summary Metrics */}
         <DashboardMetrics data={data.metrics} />
         
         <div className="grid md:grid-cols-2 gap-6">
           {/* Work Progress */}
           <DashboardProgress data={data.progress} />
           
           {/* Upcoming Work */}
           <DashboardUpcoming data={data.upcoming} />
         </div>
         
         {/* Recent Activity */}
         <DashboardActivity data={data.activity} />
       </div>
     )
   }
   ```

6. **`src/components/dashboard/DashboardMetrics.tsx`**
   ```typescript
   import { Card } from '@/components/ui/Card'
   import type { DashboardMetricsData } from '@/lib/actions/dashboard'
   
   interface DashboardMetricsProps {
     data: DashboardMetricsData
   }
   
   export function DashboardMetrics({ data }: DashboardMetricsProps) {
     const metrics = [
       { label: 'Open Tasks', value: data.open_tasks, icon: ClipboardList },
       { label: 'Overdue Tasks', value: data.overdue_tasks, icon: AlertTriangle },
       { label: 'Tasks Completed', value: data.completed_tasks, icon: CheckCircle },
       { label: 'Team Members', value: data.members, icon: Users },
       { label: 'Content Drafts', value: data.content_drafts, icon: FileText },
       { label: 'Content In Review', value: data.content_review, icon: Eye },
       { label: 'Active Campaigns', value: data.active_campaigns, icon: Target },
     ]
     
     return (
       <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
         {metrics.map((metric) => (
           <Card key={metric.label} className="p-4">
             <div className="flex items-center gap-2">
               <metric.icon className="h-4 w-4 text-muted" />
               <span className="text-sm text-muted">{metric.label}</span>
             </div>
             <div className="text-2xl font-bold mt-1">{metric.value}</div>
           </Card>
         ))}
       </div>
     )
   }
   ```

7. **`src/lib/actions/dashboard.ts`**
   ```typescript
   'use server'
   
   import { requireWorkspaceAccess } from '@/lib/actions/members'
   import type { DashboardData } from '@/types'
   
   export interface DashboardMetricsData {
     open_tasks: number
     overdue_tasks: number
     completed_tasks: number
     members: number
     content_drafts: number
     content_review: number
     active_campaigns: number
   }
   
   export interface DashboardProgressData {
     tasks: { total: number; completed: number; percentage: number }
     content: { total: number; approved: number; percentage: number }
     campaigns: { total: number; completed: number; percentage: number }
   }
   
   export interface DashboardUpcomingData {
     tasks: Array<{ id: string; title: string; due_date: string }>
     campaigns: Array<{ id: string; name: string; end_date: string }>
   }
   
   export interface DashboardActivityData {
     items: Array<{
       id: string
       type: string
       title: string
       user: { id: string; name: string; avatar: string }
       timestamp: string
     }>
   }
   
   export interface DashboardData {
     metrics: DashboardMetricsData
     progress: DashboardProgressData
     upcoming: DashboardUpcomingData
     activity: DashboardActivityData
   }
   
   export async function getWorkspaceDashboardData(workspaceId: string): Promise<DashboardData> {
     const { supabase } = await requireWorkspaceAccess(workspaceId, 'viewer')
     
     // Fetch all data in parallel
     const [
       membersResult,
       contentResult,
       campaignsResult,
       // Placeholders for Phase 04, 05
       // tasksResult,
     ] = await Promise.all([
       supabase
         .from('workspace_members')
         .select('id')
         .eq('workspace_id', workspaceId)
         .is('accepted_at', 'not', null),
       supabase
         .from('content')
         .select('status')
         .eq('workspace_id', workspaceId)
         .is('deleted_at', null),
       supabase
         .from('campaigns')
         .select('status')
         .eq('workspace_id', workspaceId)
         .is('deleted_at', null),
     ])
     
     // Calculate metrics
     const metrics: DashboardMetricsData = {
       open_tasks: 0, // PLACEHOLDER - will be real in Phase 04
       overdue_tasks: 0, // PLACEHOLDER
       completed_tasks: 0, // PLACEHOLDER
       members: membersResult.data?.length || 0,
       content_drafts: (contentResult.data || []).filter(c => c.status === 'draft').length,
       content_review: 0, // PLACEHOLDER - new status in Phase 05
       active_campaigns: (campaignsResult.data || []).filter(c => c.status === 'active').length,
     }
     
     // Calculate progress
     const progress: DashboardProgressData = {
       tasks: { total: 0, completed: 0, percentage: 0 }, // PLACEHOLDER
       content: {
         total: contentResult.data?.length || 0,
         approved: (contentResult.data || []).filter(c => c.status === 'published').length,
         percentage: contentResult.data?.length
           ? Math.round(((contentResult.data || []).filter(c => c.status === 'published').length / contentResult.data.length) * 100)
           : 0,
       },
       campaigns: {
         total: campaignsResult.data?.length || 0,
         completed: (campaignsResult.data || []).filter(c => c.status === 'completed').length,
         percentage: campaignsResult.data?.length
           ? Math.round(((campaignsResult.data || []).filter(c => c.status === 'completed').length / campaignsResult.data.length) * 100)
           : 0,
       },
     }
     
     // Placeholder for upcoming and activity
     const upcoming: DashboardUpcomingData = {
       tasks: [], // PLACEHOLDER
       campaigns: [], // PLACEHOLDER
     }
     
     const activity: DashboardActivityData = {
       items: [], // PLACEHOLDER
     }
     
     return { metrics, progress, upcoming, activity }
   }
   
   export async function getWorkspaceActivity(workspaceId: string): Promise<DashboardActivityData> {
     const { supabase } = await requireWorkspaceAccess(workspaceId, 'viewer')
     
     // PLACEHOLDER: Query recent changes from multiple tables
     // This will be implemented fully in later phases
     
     return { items: [] }
   }
   ```

---

## Files To Remove

**None** - No files need to be removed for this phase.

---

## Migration / Compatibility Considerations
n
### Backward Compatibility
1. **Existing Dashboard Layout** - Keep for non-workspace pages
2. **Existing Sidebar** - Keep for non-workspace pages
3. **Existing Pages** - Gradually migrate to workspace shell

### Fallback Strategy
For Phase 02, since some modules aren't implemented yet:
- Dashboard metrics will show placeholders (0) for unimplemented modules
- Navigation items for unimplemented modules will be visible but may show empty states
- Workspace shell will be used for new workspace pages only

### Rollback Plan
If issues arise:
1. Revert workspace shell changes
2. Revert dashboard changes
3. Revert sidebar changes
4. All changes are isolated to new files and specific modifications

---

## Testing Plan

### Unit Tests
- Test workspace shell rendering
- Test dashboard component rendering
- Test metric calculation (with placeholders)
- Test activity feed data fetching

### Integration Tests
- Test workspace shell + sidebar integration
- Test workspace shell + header integration
- Test dashboard + metrics integration

### E2E Tests
- Test Workspace Selector → Dashboard flow
- Test Dashboard navigation
- Test Sidebar visibility

### Permission Tests
- Test dashboard access control
- Test workspace shell access control

### Workspace Isolation Tests
- Test dashboard data scoping

### Regression Tests
- Test existing workspace functionality
- Test existing navigation functionality

---

## Acceptance Criteria Checklist

### Functional Requirements
- [ ] Workspace shell layout exists at `/workspace/[id]/layout.tsx`
- [ ] Workspace shell includes workspace-aware sidebar
- [ ] Workspace shell includes workspace header
- [ ] Workspace dashboard page exists at `/workspace/[id]/dashboard`
- [ ] Dashboard shows workspace name in header
- [ ] Dashboard shows summary metrics (with placeholders)
- [ ] Dashboard shows work progress section
- [ ] Dashboard shows upcoming work section
- [ ] Dashboard shows recent activity feed
- [ ] Sidebar shows grouped navigation
- [ ] Sidebar only visible inside workspace
- [ ] Publishing removed from sidebar
- [ ] Calendar renamed to "Marketing Calendar"
- [ ] `activateWorkspace()` redirects to `/workspace/[id]/dashboard`
- [ ] All workspace pages use workspace shell
- [ ] All existing functionality still works

### Non-Functional Requirements
- [ ] All static analysis passes
- [ ] All existing tests still pass
- [ ] No regressions
- [ ] Performance maintained
- [ ] Mobile responsive
- [ ] Accessible

### User Stories
- [ ] As a user, I can see a workspace dashboard when I open a workspace
- [ ] As a user, I can navigate workspace modules easily
- [ ] As a user, the sidebar only appears in workspace context

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
