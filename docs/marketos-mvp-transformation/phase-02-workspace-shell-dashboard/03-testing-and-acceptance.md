# Phase 02 — Workspace Shell + Dashboard — Testing and Acceptance

---

## Testing Overview

This phase introduces the **Workspace Shell** and **Workspace Dashboard**. Testing focuses on:
1. Workspace shell rendering and layout
2. Dashboard data fetching and display
3. Navigation within workspace
4. Workspace context maintenance
5. Backward compatibility

---

## Unit Tests

### Workspace Shell Tests

**File:** `__tests__/components/workspace/WorkspaceShell.test.tsx`

```typescript
import { render, screen } from '@testing-library/react'
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell'
import type { Workspace } from '@/types'

const mockWorkspace: Workspace = {
  id: 'ws-1',
  name: 'Test Workspace',
  owner_id: 'user-1',
  logo_url: null,
  settings: {},
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  deleted_at: null,
}

describe('WorkspaceShell', () => {
  it('renders workspace header with name', () => {
    render(
      <WorkspaceShell workspace={mockWorkspace}>
        <div>Child content</div>
      </WorkspaceShell>
    )
    
    expect(screen.getByText('Test Workspace')).toBeInTheDocument()
  })

  it('renders sidebar', () => {
    render(
      <WorkspaceShell workspace={mockWorkspace}>
        <div>Child content</div>
      </WorkspaceShell>
    )
    
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Tasks')).toBeInTheDocument()
    expect(screen.getByText('Content')).toBeInTheDocument()
  })

  it('renders children', () => {
    render(
      <WorkspaceShell workspace={mockWorkspace}>
        <div>Child content</div>
      </WorkspaceShell>
    )
    
    expect(screen.getByText('Child content')).toBeInTheDocument()
  })

  it('renders grouped navigation', () => {
    render(
      <WorkspaceShell workspace={mockWorkspace}>
        <div>Child content</div>
      </WorkspaceShell>
    )
    
    expect(screen.getByText('WORK')).toBeInTheDocument()
    expect(screen.getByText('STRATEGY')).toBeInTheDocument()
    expect(screen.getByText('CALENDAR')).toBeInTheDocument()
    expect(screen.getByText('INSIGHTS')).toBeInTheDocument()
    expect(screen.getByText('TEAM')).toBeInTheDocument()
    expect(screen.getByText('SETTINGS')).toBeInTheDocument()
  })

  it('does not show Publishing in navigation', () => {
    render(
      <WorkspaceShell workspace={mockWorkspace}>
        <div>Child content</div>
      </WorkspaceShell>
    )
    
    expect(screen.queryByText('Publishing')).not.toBeInTheDocument()
  })

  it('shows Marketing Calendar instead of Calendar', () => {
    render(
      <WorkspaceShell workspace={mockWorkspace}>
        <div>Child content</div>
      </WorkspaceShell>
    )
    
    expect(screen.getByText('Marketing Calendar')).toBeInTheDocument()
    expect(screen.queryByText('Calendar')).not.toBeInTheDocument()
  })
})
```

### Dashboard Component Tests

**File:** `__tests__/components/dashboard/Dashboard.test.tsx`

```typescript
import { render, screen } from '@testing-library/react'
import { Dashboard } from '@/components/dashboard/Dashboard'
import type { DashboardData } from '@/lib/actions/dashboard'

const mockDashboardData: DashboardData = {
  metrics: {
    open_tasks: 5,
    overdue_tasks: 2,
    completed_tasks: 10,
    members: 3,
    content_drafts: 4,
    content_review: 1,
    active_campaigns: 2,
  },
  progress: {
    tasks: { total: 15, completed: 10, percentage: 67 },
    content: { total: 5, approved: 3, percentage: 60 },
    campaigns: { total: 2, completed: 1, percentage: 50 },
  },
  upcoming: {
    tasks: [
      { id: 'task-1', title: 'Complete project', due_date: '2024-01-15' },
    ],
    campaigns: [
      { id: 'camp-1', name: 'Summer campaign', end_date: '2024-01-20' },
    ],
  },
  activity: {
    items: [
      {
        id: 'act-1',
        type: 'task_created',
        title: 'Created task: Complete project',
        user: { id: 'user-1', name: 'John Doe', avatar: '/avatar.jpg' },
        timestamp: '2024-01-10T10:00:00Z',
      },
    ],
  },
}

describe('Dashboard', () => {
  it('renders dashboard title', () => {
    render(<Dashboard data={mockDashboardData} />)
    
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('renders all metric cards', () => {
    render(<Dashboard data={mockDashboardData} />)
    
    expect(screen.getByText('Open Tasks')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    
    expect(screen.getByText('Overdue Tasks')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    
    expect(screen.getByText('Tasks Completed')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    
    expect(screen.getByText('Team Members')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('renders progress sections', () => {
    render(<Dashboard data={mockDashboardData} />)
    
    expect(screen.getByText('Work Progress')).toBeInTheDocument()
    expect(screen.getByText('Upcoming Work')).toBeInTheDocument()
  })

  it('renders activity feed', () => {
    render(<Dashboard data={mockDashboardData} />)
    
    expect(screen.getByText('Recent Activity')).toBeInTheDocument()
    expect(screen.getByText('Created task: Complete project')).toBeInTheDocument()
  })
})
```

### Dashboard Metrics Tests

**File:** `__tests__/components/dashboard/DashboardMetrics.test.tsx`

```typescript
import { render, screen } from '@testing-library/react'
import { DashboardMetrics } from '@/components/dashboard/DashboardMetrics'
import type { DashboardMetricsData } from '@/lib/actions/dashboard'

const mockMetrics: DashboardMetricsData = {
  open_tasks: 5,
  overdue_tasks: 2,
  completed_tasks: 10,
  members: 3,
  content_drafts: 4,
  content_review: 1,
  active_campaigns: 2,
}

describe('DashboardMetrics', () => {
  it('renders all metric cards', () => {
    render(<DashboardMetrics data={mockMetrics} />)
    
    const metricLabels = [
      'Open Tasks',
      'Overdue Tasks',
      'Tasks Completed',
      'Team Members',
      'Content Drafts',
      'Content In Review',
      'Active Campaigns',
    ]
    
    metricLabels.forEach(label => {
      expect(screen.getByText(label)).toBeInTheDocument()
    })
  })

  it('renders metric values', () => {
    render(<DashboardMetrics data={mockMetrics} />)
    
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('handles zero values', () => {
    const zeroMetrics: DashboardMetricsData = {
      open_tasks: 0,
      overdue_tasks: 0,
      completed_tasks: 0,
      members: 0,
      content_drafts: 0,
      content_review: 0,
      active_campaigns: 0,
    }
    
    render(<DashboardMetrics data={zeroMetrics} />)
    
    expect(screen.getAllByText('0').length).toBe(7)
  })
})
```

---

## Integration Tests

### Workspace Shell Integration

**File:** `__tests__/integration/workspace-shell.test.ts`

```typescript
import { render, screen } from '@testing-library/react'
import WorkspaceLayout from '@/app/(dashboard)/workspace/[id]/layout'
import { getActiveWorkspace } from '@/lib/actions/workspace'

// Mock workspace data
const mockWorkspace = {
  id: 'ws-1',
  name: 'Test Workspace',
  owner_id: 'user-1',
  logo_url: null,
  settings: {},
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  deleted_at: null,
}

// Mock getActiveWorkspace
vi.mock('@/lib/actions/workspace', () => ({
  getActiveWorkspace: vi.fn(() => Promise.resolve(mockWorkspace)),
}))

describe('Workspace Shell Integration', () => {
  it('renders workspace shell with children', async () => {
    render(
      await WorkspaceLayout({
        children: <div>Test content</div>,
        params: { id: 'ws-1' },
      })
    )
    
    expect(screen.getByText('Test Workspace')).toBeInTheDocument()
    expect(screen.getByText('Test content')).toBeInTheDocument()
  })

  it('renders sidebar with workspace navigation', async () => {
    render(
      await WorkspaceLayout({
        children: <div>Test content</div>,
        params: { id: 'ws-1' },
      })
    )
    
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Tasks')).toBeInTheDocument()
    expect(screen.getByText('SWOT')).toBeInTheDocument()
  })
})
```

### Dashboard Data Fetching

**File:** `__tests__/integration/dashboard-data.test.ts`

```typescript
import { getWorkspaceDashboardData } from '@/lib/actions/dashboard'

describe('Dashboard Data Fetching', () => {
  it('returns dashboard data with metrics', async () => {
    // Mock Supabase
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: (table: string) => {
          if (table === 'workspace_members') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    data: [{ id: 'mem-1' }, { id: 'mem-2' }, { id: 'mem-3' }],
                    error: null,
                  }),
                }),
              }),
            }
          }
          if (table === 'content') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    data: [
                      { status: 'draft' },
                      { status: 'draft' },
                      { status: 'draft' },
                      { status: 'draft' },
                      { status: 'published' },
                    ],
                    error: null,
                  }),
                }),
              }),
            }
          }
          if (table === 'campaigns') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    data: [
                      { status: 'active' },
                      { status: 'completed' },
                    ],
                    error: null,
                  }),
                }),
              }),
            }
          }
          return { select: () => ({}) }
        },
      }),
    }))

    const data = await getWorkspaceDashboardData('ws-1')
    
    expect(data.metrics.members).toBe(3)
    expect(data.metrics.content_drafts).toBe(4)
    expect(data.metrics.active_campaigns).toBe(1)
    expect(data.progress.content.total).toBe(5)
    expect(data.progress.content.approved).toBe(1)
  })

  it('returns zero for unimplemented modules', async () => {
    // Mock Supabase with no data
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: () => ({
          select: () => ({
            eq: () => ({
              is: () => ({
                data: [],
                error: null,
              }),
            }),
          }),
        }),
      }),
    }))

    const data = await getWorkspaceDashboardData('ws-1')
    
    expect(data.metrics.open_tasks).toBe(0)
    expect(data.metrics.overdue_tasks).toBe(0)
    expect(data.metrics.completed_tasks).toBe(0)
  })
})
```

---

## E2E Tests

### Workspace Entry Flow

**File:** `e2e/workspace-shell.spec.ts`

```typescript
import { test, expect } from '@playwright/test'

test.describe('Workspace Shell + Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Login as test user
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/workspace')
  })

  test('Workspace Selector → Dashboard flow', async ({ page }) => {
    // Click on first workspace
    await page.locator('.workspace-card').first().click()
    
    // Should redirect to workspace dashboard
    await expect(page).toHaveURL(^/workspace/[^/]+/dashboard$/)
    
    // Should see dashboard title
    await expect(page.locator('h1:has-text("Dashboard")')).toBeVisible()
    
    // Should see workspace name in header
    const workspaceName = await page.locator('.workspace-header h1').first().textContent()
    expect(workspaceName).toBeTruthy()
  })

  test('Dashboard shows metrics', async ({ page }) => {
    // Open workspace
    await page.locator('.workspace-card').first().click()
    await page.waitForURL(^/workspace/[^/]+/dashboard$/)
    
    // Should see metric cards
    await expect(page.locator('text=Open Tasks')).toBeVisible()
    await expect(page.locator('text=Overdue Tasks')).toBeVisible()
    await expect(page.locator('text=Tasks Completed')).toBeVisible()
    await expect(page.locator('text=Team Members')).toBeVisible()
    await expect(page.locator('text=Content Drafts')).toBeVisible()
    await expect(page.locator('text=Active Campaigns')).toBeVisible()
  })

  test('Sidebar is visible in workspace', async ({ page }) => {
    // Open workspace
    await page.locator('.workspace-card').first().click()
    await page.waitForURL(^/workspace/[^/]+/dashboard$/)
    
    // Should see sidebar
    await expect(page.locator('aside')).toBeVisible()
    
    // Should see navigation groups
    await expect(page.locator('text=WORK')).toBeVisible()
    await expect(page.locator('text=STRATEGY')).toBeVisible()
    await expect(page.locator('text=CALENDAR')).toBeVisible()
    await expect(page.locator('text=INSIGHTS')).toBeVisible()
    await expect(page.locator('text=TEAM')).toBeVisible()
    await expect(page.locator('text=SETTINGS')).toBeVisible()
  })

  test('Sidebar has grouped navigation items', async ({ page }) => {
    // Open workspace
    await page.locator('.workspace-card').first().click()
    await page.waitForURL(^/workspace/[^/]+/dashboard$/)
    
    // WORK group
    await expect(page.locator('text=Dashboard')).toBeVisible()
    await expect(page.locator('text=Tasks')).toBeVisible()
    await expect(page.locator('text=Content')).toBeVisible()
    await expect(page.locator('text=Media')).toBeVisible()
    
    // STRATEGY group
    await expect(page.locator('text=SWOT')).toBeVisible()
    await expect(page.locator('text=Strategy')).toBeVisible()
    await expect(page.locator('text=Planning')).toBeVisible()
    
    // CALENDAR group
    await expect(page.locator('text=Marketing Calendar')).toBeVisible()
    
    // INSIGHTS group
    await expect(page.locator('text=Analytics')).toBeVisible()
    await expect(page.locator('text=Reports')).toBeVisible()
    
    // TEAM group
    await expect(page.locator('text=Members')).toBeVisible()
    
    // SETTINGS group
    await expect(page.locator('text=Workspace Settings')).toBeVisible()
    await expect(page.locator('text=Billing')).toBeVisible()
  })

  test('Publishing is not in navigation', async ({ page }) => {
    // Open workspace
    await page.locator('.workspace-card').first().click()
    await page.waitForURL(^/workspace/[^/]+/dashboard$/)
    
    // Should NOT see Publishing
    await expect(page.locator('text=Publishing')).not.toBeVisible()
  })

  test('Navigation between workspace modules works', async ({ page }) => {
    // Open workspace
    await page.locator('.workspace-card').first().click()
    await page.waitForURL(^/workspace/[^/]+/dashboard$/)
    
    // Click on Tasks
    await page.click('text=Tasks')
    await expect(page).toHaveURL(^/workspace/[^/]+/tasks$/)
    
    // Click on SWOT
    await page.click('text=SWOT')
    await expect(page).toHaveURL(^/workspace/[^/]+/swot$/)
    
    // Click on Dashboard
    await page.click('text=Dashboard')
    await expect(page).toHaveURL(^/workspace/[^/]+/dashboard$/)
  })

  test('Workspace Selector has no sidebar', async ({ page }) => {
    // Go back to workspace selector
    await page.goto('/workspace')
    
    // Should NOT see sidebar
    await expect(page.locator('aside')).not.toBeVisible()
  })
})
```

---

## Permission Tests

**File:** `__tests__/permissions/workspace-shell.test.ts`

```typescript
import { getWorkspaceDashboardData } from '@/lib/actions/dashboard'

describe('Workspace Shell Permissions', () => {
  it('should allow viewer to access dashboard', async () => {
    // Mock viewer role
    vi.mock('@/lib/actions/members', () => ({
      requireWorkspaceAccess: vi.fn(() => ({
        supabase: {},
        user: { id: 'user-1' },
        role: 'viewer',
      })),
    }))

    // Should not throw
    await expect(getWorkspaceDashboardData('ws-1'))
      .resolves
      .toBeDefined()
  })

  it('should allow editor to access dashboard', async () => {
    // Mock editor role
    vi.mock('@/lib/actions/members', () => ({
      requireWorkspaceAccess: vi.fn(() => ({
        supabase: {},
        user: { id: 'user-1' },
        role: 'editor',
      })),
    }))

    // Should not throw
    await expect(getWorkspaceDashboardData('ws-1'))
      .resolves
      .toBeDefined()
  })

  it('should allow owner to access dashboard', async () => {
    // Mock owner role
    vi.mock('@/lib/actions/members', () => ({
      requireWorkspaceAccess: vi.fn(() => ({
        supabase: {},
        user: { id: 'user-1' },
        role: 'owner',
      })),
    }))

    // Should not throw
    await expect(getWorkspaceDashboardData('ws-1'))
      .resolves
      .toBeDefined()
  })

  it('should deny access to non-member', async () => {
    // Mock non-member (throws error)
    vi.mock('@/lib/actions/members', () => ({
      requireWorkspaceAccess: vi.fn(() => {
        throw new Error('Forbidden')
      }),
    }))

    await expect(getWorkspaceDashboardData('ws-1'))
      .rejects
      .toThrow('Forbidden')
  })
})
```

---

## Workspace Isolation Tests

**File:** `__tests__/isolation/workspace-shell.test.ts`

```typescript
import { getWorkspaceDashboardData } from '@/lib/actions/dashboard'

describe('Workspace Shell Isolation', () => {
  it('should only return data for the specified workspace', async () => {
    // Mock Supabase with data from multiple workspaces
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: (table: string) => {
          if (table === 'workspace_members') {
            return {
              select: () => ({
                eq: (col: string, val: string) => {
                  if (col === 'workspace_id' && val === 'ws-1') {
                    return {
                      is: () => ({
                        data: [{ id: 'mem-1' }, { id: 'mem-2' }],
                        error: null,
                      }),
                    }
                  }
                  return { is: () => ({ data: [], error: null }) }
                },
              }),
            }
          }
          if (table === 'content') {
            return {
              select: () => ({
                eq: (col: string, val: string) => {
                  if (col === 'workspace_id' && val === 'ws-1') {
                    return {
                      is: () => ({
                        data: [{ status: 'draft' }, { status: 'draft' }],
                        error: null,
                      }),
                    }
                  }
                  // This data should NOT be included
                  if (col === 'workspace_id' && val === 'ws-2') {
                    return {
                      is: () => ({
                        data: [{ status: 'draft' }, { status: 'draft' }, { status: 'draft' }],
                        error: null,
                      }),
                    }
                  }
                  return { is: () => ({ data: [], error: null }) }
                },
              }),
            }
          }
          return { select: () => ({}) }
        },
      }),
    }))

    const data = await getWorkspaceDashboardData('ws-1')
    
    // Should only count ws-1 content
    expect(data.metrics.content_drafts).toBe(2)
    expect(data.metrics.members).toBe(2)
  })

  it('should throw error for invalid workspace', async () => {
    // Mock Supabase to return no workspace
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: () => ({
          select: () => ({
            eq: () => ({
              is: () => ({
                data: [],
                error: null,
              }),
            }),
          }),
        }),
      }),
    }))

    await expect(getWorkspaceDashboardData('invalid-id'))
      .rejects
      .toThrow()
  })
})
```

---

## Regression Tests

### Existing Functionality

**File:** `__tests__/regression/workspace-shell.test.ts`

```typescript
import { getWorkspaces, createWorkspace } from '@/lib/actions/workspace'

describe('Existing Workspace Functionality', () => {
  it('getWorkspaces still works', async () => {
    // Mock Supabase
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: (table: string) => {
          if (table === 'workspaces') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    order: () => ({
                      data: [{ id: 'ws-1', name: 'Workspace 1', owner_id: 'user-1' }],
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          return { select: () => ({}) }
        },
      }),
    }))

    const workspaces = await getWorkspaces()
    
    expect(workspaces.length).toBe(1)
    expect(workspaces[0].name).toBe('Workspace 1')
  })

  it('createWorkspace still works', async () => {
    // Mock Supabase
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: () => ({
          insert: () => ({
            data: { id: 'ws-new' },
            error: null,
          }),
        }),
      }),
    }))

    const formData = new FormData()
    formData.set('name', 'New Workspace')
    
    const result = await createWorkspace(undefined, formData)
    
    expect(result.success).toBe(true)
  })
})
```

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
- [ ] Sidebar shows grouped navigation (WORK, STRATEGY, CALENDAR, INSIGHTS, TEAM, SETTINGS)
- [ ] Sidebar only visible inside workspace
- [ ] Publishing removed from sidebar
- [ ] Calendar renamed to "Marketing Calendar" in sidebar
- [ ] `activateWorkspace()` redirects to `/workspace/[id]/dashboard`
- [ ] All workspace pages use workspace shell
- [ ] All existing functionality still works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### User Stories
- [ ] As a user, I can see a workspace dashboard when I open a workspace
- [ ] As a user, I can navigate workspace modules easily
- [ ] As a user, the sidebar only appears in workspace context

---

## Test Execution Order

1. **Static Analysis**
2. **Unit Tests**
3. **Integration Tests**
4. **Permission Tests**
5. **Workspace Isolation Tests**
6. **Regression Tests**
7. **E2E Tests**

---

## Success Criteria

### Phase 02 is Complete When:
1. ✅ All static analysis passes
2. ✅ All unit tests pass
3. ✅ All integration tests pass
4. ✅ All permission tests pass
5. ✅ All workspace isolation tests pass
6. ✅ All regression tests pass
7. ✅ All E2E tests pass
8. ✅ All acceptance criteria are met
9. ✅ No critical bugs
10. ✅ Documentation is complete
11. ✅ Code review is completed

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
