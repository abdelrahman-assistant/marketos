# Phase 01 — Workspace Entry — Implementation Plan

---

## Frontend Changes

### Routes
- **No new routes** - Use existing `/workspace` route
- **Modify redirects** - Update where users go after login and workspace activation

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Home Page | Modify redirect | `src/app/page.tsx` | Redirect to `/workspace` instead of `/content` |
| Auth Callback | Modify redirect | `src/app/auth/callback/page.tsx` | Redirect to `/workspace` after login |
| Workspace Page | Enhance | `src/app/(dashboard)/workspace/page.tsx` | Add metrics, improve UI |

### Components
| Component | Change | File | Notes |
|-----------|--------|------|-------|
| WorkspaceManager | Enhance | `src/components/WorkspaceManager.tsx` | Add metrics to cards, improve empty state |
| Sidebar | No change | `src/components/Sidebar.tsx` | Will be modified in Phase 02 |
| DashboardShell | No change | `src/components/DashboardShell.tsx` | Will be modified in Phase 02 |

### Navigation
- **Workspace Selector** (`/workspace`): No sidebar
- **All other pages**: Sidebar will be added in Phase 02

### States
| State | Handling | Notes |
|-------|----------|-------|
| No workspaces | Show create workspace modal | Existing functionality |
| Loading workspaces | Show loading state | Add if not existing |
| Error loading workspaces | Show error state | Add if not existing |
| Empty search results | Show "No workspaces match" | Existing functionality |

### Forms
- **Create Workspace Form**: No changes (existing)
- **Edit Workspace Form**: No changes (existing)

### Interactions
| Interaction | Implementation | Notes |
|-------------|----------------|-------|
| Click workspace card "Open" | `activateWorkspace(workspace.id)` | Modify redirect target |
| Click "New Workspace" | Open create modal | Existing |
| Search workspaces | Filter list | Existing |
| Click workspace card menu | Edit/Archive | Existing |

---

## Backend Changes

### APIs
- **No new APIs** - Use existing workspace actions

### Server Actions
| Action | Change | File | Notes |
|--------|--------|------|-------|
| `activateWorkspace` | Modify redirect | `src/lib/actions/workspace.ts` | Change from `/content` to `/workspace/[id]/dashboard` |
| `getWorkspaceManagementData` | Add metrics | `src/lib/actions/workspace.ts` | Add task count (placeholder) |

### Services
- **No new services** - Use existing workspace utilities

### Authorization
- **No changes** - Existing workspace access control is sufficient

### Validation
- **No changes** - Existing validation is sufficient

---

## Database Changes

### Existing Tables
- **workspaces** - No changes needed
- **workspace_members** - No changes needed
- **content** - No changes needed (use existing posts_count)

### New Tables
- **None** - No new tables for this phase

### Modified Tables
- **None** - No table modifications for this phase

### Relationships
- **None** - No new relationships for this phase

### Indexes
- **None** - No new indexes needed

### Constraints
- **None** - No new constraints needed

### Migrations
- **None** - No database migrations needed for this phase

---

## Permissions

### Permission Matrix

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Workspace Selector | ✅ | ✅ | ✅ | ❌ |
| View Workspace List | ✅ | ✅ | ✅ | ❌ |
| Create Workspace | ✅ | ❌ | ❌ | ❌ |
| Open Workspace | ✅ | ✅ | ✅ | ❌ |
| Edit Workspace | ✅ | ❌ | ❌ | ❌ |
| Archive Workspace | ✅ | ❌ | ❌ | ❌ |

**Note:** Admin/Manager/Employee roles will be implemented in Phase 03. For Phase 01, we use the existing owner/editor/viewer model and map:
- `owner` → Admin (for now)
- `editor` → Manager (for now)
- `viewer` → Employee (for now)

### Permission Implementation
- **Workspace Selector**: Accessible to all authenticated users
- **Workspace List**: Shows workspaces user has access to (owner or member)
- **Create Workspace**: Only for users who can create workspaces (owners)
- **Open Workspace**: Only for workspaces user has access to

---

## Data Flow

### User Journey: Login → Workspace Selector

```
User Action: Login
  ↓
Frontend: Auth callback page
  ↓
Server Action: getUser() (Supabase)
  ↓
Check: Does user have any workspaces?
  ↓
If NO: Redirect to /workspace/create
  ↓
If YES: Redirect to /workspace
  ↓
Frontend: Workspace page loads
  ↓
Server Action: getWorkspaceManagementData()
  ↓
Backend: Query workspaces + content counts + last activity
  ↓
Return: Workspace list with metrics
  ↓
Frontend: Render WorkspaceManager with workspace cards
  ↓
User sees: Workspace Selector with cards showing metrics
```

### User Journey: Select Workspace

```
User Action: Click "Open" on workspace card
  ↓
Frontend: Call activateWorkspace(workspaceId)
  ↓
Server Action: activateWorkspace(workspaceId)
  ↓
Backend: Validate workspace access
  ↓
Backend: Set active_workspace cookie
  ↓
Backend: Redirect to /workspace/[id]/dashboard
  ↓
Frontend: Redirect to workspace dashboard
  ↓
Note: /workspace/[id]/dashboard will be created in Phase 02
  ↓
For Phase 01: Redirect to /content as fallback
```

### Workspace Metrics Calculation

```
Server Action: getWorkspaceManagementData()
  ↓
Query 1: Get user's workspaces (owned + member)
  ↓
Query 2: Get content counts per workspace (existing)
  ↓
Query 3: Get last activity per workspace (existing)
  ↓
Query 4: Get member counts per workspace (NEW for Phase 01)
  ↓
Query 5: Get task counts per workspace (PLACEHOLDER - will be real in Phase 04)
  ↓
Combine: Workspace data with metrics
  ↓
Return: Enhanced workspace list
```

---

## Existing Code Reuse

### Components to Reuse
- `WorkspaceManager` - Existing component, enhance it
- `Card` - Existing UI component
- `Button` - Existing UI component
- `Input` - Existing UI component (for search)
- `Modal` - Existing UI component (for create/edit)
- `Toast` - Existing UI component (for notifications)

### Utilities to Reuse
- `createClient` - Supabase client
- `requireUser` - User authentication
- `getWorkspaces` - Workspace queries
- `timeAgo` - Date formatting (already in WorkspaceManager)

### Styles to Reuse
- All existing CSS classes and design tokens
- No new styling needed

---

## Files Likely Affected

### Modified Files

1. **`src/app/page.tsx`**
   ```typescript
   // Current: Likely redirects to /content or /dashboard
   // Change: Redirect to /workspace
   export default function Home() {
     redirect('/workspace')
   }
   ```

2. **`src/app/auth/callback/page.tsx`**
   ```typescript
   // Current: Redirects to some page after auth
   // Change: Redirect to /workspace
   export default async function AuthCallbackPage() {
     // ... auth logic
     redirect('/workspace')
   }
   ```

3. **`src/lib/actions/workspace.ts`**
   ```typescript
   // Current: activateWorkspace redirects to /content
   // Change: Redirect to /workspace/[id]/dashboard
   export async function activateWorkspace(workspaceId: string) {
     // ... validation logic
     cookieStore.set('active_workspace', workspaceId, { ... })
     
     // NEW: Check if dashboard exists, otherwise fallback to /content
     // For Phase 01, we'll use /content as fallback
     // Phase 02 will create /workspace/[id]/dashboard
     redirect('/content') // Keep for Phase 01, change in Phase 02
   }
   
   // Enhance getWorkspaceManagementData to include member counts
   export async function getWorkspaceManagementData() {
     // ... existing queries
     
     // NEW: Get member counts per workspace
     const { data: memberRows } = await supabase
       .from('workspace_members')
       .select('workspace_id')
       .eq('accepted_at', 'is', null)
       .in('workspace_id', ids)
     
     const memberCounts = new Map<string, number>()
     for (const m of memberRows || []) {
       memberCounts.set(m.workspace_id, (memberCounts.get(m.workspace_id) || 0) + 1)
     }
     
     return workspaces.map((w) => ({
       ...existingData,
       members_count: memberCounts.get(w.id) || 0,
       tasks_count: 0, // PLACEHOLDER - will be real in Phase 04
     }))
   }
   ```

4. **`src/app/(dashboard)/workspace/WorkspaceManager.tsx`**
   ```typescript
   // Enhance workspace cards to show metrics
   function WorkspaceCard({ workspace }: { workspace: WorkspaceManagementData }) {
     return (
       <Card>
         {/* ... existing header with logo/name */}
         
         {/* NEW: Metrics section */}
         <div className="flex gap-4 text-xs text-muted">
           <span>{workspace.members_count} members</span>
           <span>{workspace.tasks_count} tasks</span>
           <span>{workspace.posts_count} posts</span>
         </div>
         
         {/* ... existing platforms and last activity */}
         
         {/* NEW: Open button redirects to dashboard (future) */}
         <Button onClick={() => activateWorkspace(workspace.id)}>
           Open
         </Button>
       </Card>
     )
   }
   ```

### Files to Verify (No Changes Needed)
- `src/lib/supabase/server.ts` - Supabase client creation
- `src/lib/supabase/guards.ts` - Authentication guards
- `src/components/ui/` - UI components

---

## Files To Create

**None** - This phase only modifies existing files.

---

## Files To Remove

**None** - No files need to be removed for this phase.

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing `/workspace` route** - Will be enhanced, not replaced
2. **Existing workspace functionality** - All existing features will continue to work
3. **Existing redirects** - Will be updated to new targets

### Fallback Strategy
For Phase 01, since `/workspace/[id]/dashboard` doesn't exist yet:
```typescript
// In activateWorkspace()
const dashboardExists = false // Check if Phase 02 is complete
if (dashboardExists) {
  redirect(`/workspace/${workspaceId}/dashboard`)
} else {
  redirect('/content') // Fallback for Phase 01
}
```

### Rollback Plan
If issues arise:
1. Revert changes to `activateWorkspace()` redirect
2. Revert changes to auth callback redirect
3. Revert changes to workspace page
4. All changes are isolated to these files, so rollback is simple

### Feature Flag
Consider adding a feature flag to toggle the new entry flow:
```typescript
// In .env
NEXT_PUBLIC_NEW_ENTRY_FLOW=true

// In code
const useNewEntryFlow = process.env.NEXT_PUBLIC_NEW_ENTRY_FLOW === 'true'
if (useNewEntryFlow) {
  redirect('/workspace')
} else {
  redirect('/content')
}
```

---

## Testing Plan

### Unit Tests

1. **Test workspace activation redirect**
   ```typescript
   // Test that activateWorkspace sets cookie and redirects
   test('activateWorkspace redirects to dashboard', async () => {
     const result = await activateWorkspace('workspace-123')
     // Verify cookie is set
     // Verify redirect target
   })
   ```

2. **Test workspace metrics calculation**
   ```typescript
   // Test that getWorkspaceManagementData returns correct metrics
   test('getWorkspaceManagementData returns member counts', async () => {
     const data = await getWorkspaceManagementData()
     expect(data[0].members_count).toBeDefined()
     expect(data[0].tasks_count).toBe(0) // Placeholder
   })
   ```

### Integration Tests

1. **Test Login → Workspace Selector flow**
   ```typescript
   test('Login redirects to workspace selector', async () => {
     // Mock auth
     // Trigger login
     // Verify redirect to /workspace
   })
   ```

2. **Test Workspace Selector → Dashboard flow**
   ```typescript
   test('Opening workspace redirects to dashboard', async () => {
     // Mock workspace activation
     // Trigger open workspace
     // Verify redirect to /content (fallback for Phase 01)
   })
   ```

### E2E Tests

1. **Test new user flow**
   ```
   User registers
   → Redirects to /workspace/create
   → Creates workspace
   → Redirects to /workspace
   → Sees workspace card
   → Clicks "Open"
   → Redirects to /content (fallback)
   ```

2. **Test existing user flow**
   ```
   User logs in
   → Redirects to /workspace
   → Sees list of workspaces
   → Clicks "Open" on a workspace
   → Redirects to /content (fallback)
   ```

3. **Test workspace metrics display**
   ```
   User logs in
   → Redirects to /workspace
   → Sees workspace cards with:
     - Member count
     - Task count (0 for Phase 01)
     - Post count
     - Last activity
   ```

### Permission Tests

1. **Test workspace access control**
   ```typescript
   test('User can only see their workspaces', async () => {
     // Create workspace for User A
     // Login as User B
     // Verify User B cannot see User A's workspace
   })
   ```

### Workspace Isolation Tests

1. **Test workspace data scoping**
   ```typescript
   test('Workspace metrics are workspace-scoped', async () => {
     // Create workspaces for User A
     // Verify metrics are correct for each workspace
   })
   ```

### Regression Tests

1. **Test existing workspace functionality**
   ```typescript
   test('Existing workspace CRUD still works', async () => {
     // Test create, read, update, delete, archive
   })
   ```

2. **Test existing auth functionality**
   ```typescript
   test('Login/logout still works', async () => {
     // Test auth flow
   })
   ```

---

## Acceptance Criteria Checklist

### Functional
- [ ] Login redirects to `/workspace`
- [ ] Workspace Selector page loads correctly
- [ ] Workspace cards display member count
- [ ] Workspace cards display task count (placeholder: 0)
- [ ] Workspace cards display content count
- [ ] Workspace cards display last activity
- [ ] Workspace search works
- [ ] Create new workspace works
- [ ] Open workspace button works
- [ ] `activateWorkspace()` redirects to `/content` (fallback)
- [ ] Active workspace cookie is set correctly
- [ ] Workspace Selector has NO sidebar

### Non-Functional
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### User Stories
- [ ] As a user, I can see all my workspaces after login
- [ ] As a user, I can see workspace summary metrics
- [ ] As a user, I can search for a workspace
- [ ] As a user, I can create a new workspace
- [ ] As a user, I can open a workspace
- [ ] As a new user, I am guided to create my first workspace

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
