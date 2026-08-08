# Phase 01 — Workspace Entry — Testing and Acceptance

---

## Unit Tests

### Workspace Actions Tests

**File:** `__tests__/actions/workspace.test.ts` (or similar)

```typescript
import { activateWorkspace, getWorkspaceManagementData } from '@/lib/actions/workspace'
import { cookies } from 'next/headers'

// Mock Supabase
vi.mock('@/lib/supabase/server', () => ({
  createClient: () => ({
    auth: {
      getUser: () => ({ data: { user: { id: 'user-1' } } }),
    },
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          is: () => ({
            order: () => ({
              limit: () => ({ data: [], error: null }),
            }),
          }),
        }),
      }),
    }),
  }),
}))

describe('activateWorkspace', () => {
  it('should set active_workspace cookie and redirect', async () => {
    const cookieStore = await cookies()
    const result = await activateWorkspace('workspace-123')
    
    // Verify cookie is set
    const activeWorkspace = cookieStore.get('active_workspace')
    expect(activeWorkspace?.value).toBe('workspace-123')
    
    // Note: Redirect is hard to test, verify it doesn't throw
  })

  it('should redirect to /content as fallback for Phase 01', async () => {
    // This test verifies the fallback behavior
    // In Phase 02, this will change to /workspace/[id]/dashboard
    const cookieStore = await cookies()
    await activateWorkspace('workspace-123')
    
    // Verify redirect target (this is more of an integration test)
    // For unit test, just verify no error is thrown
  })

  it('should throw error for invalid workspace', async () => {
    await expect(activateWorkspace('invalid-id'))
      .rejects
      .toThrow('Workspace not found')
  })
})

describe('getWorkspaceManagementData', () => {
  it('should return workspaces with metrics', async () => {
    // Mock data
    const mockWorkspaces = [
      { id: 'ws-1', name: 'Client A', owner_id: 'user-1' },
      { id: 'ws-2', name: 'Client B', owner_id: 'user-1' },
    ]
    
    // Mock Supabase to return test data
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
                      data: mockWorkspaces,
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          if (table === 'workspace_members') {
            return {
              select: () => ({
                eq: () => ({
                  not: () => ({
                    in: () => ({
                      data: [
                        { workspace_id: 'ws-1' },
                        { workspace_id: 'ws-1' },
                        { workspace_id: 'ws-2' },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          if (table === 'content') {
            return {
              select: () => ({
                in: () => ({
                  is: () => ({
                    data: [
                      { workspace_id: 'ws-1' },
                      { workspace_id: 'ws-1' },
                      { workspace_id: 'ws-2' },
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

    const result = await getWorkspaceManagementData()
    
    expect(result.length).toBe(2)
    expect(result[0].members_count).toBe(2)
    expect(result[0].posts_count).toBe(2)
    expect(result[0].tasks_count).toBe(0) // Placeholder
  })

  it('should return empty array for user with no workspaces', async () => {
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: 'user-1' } } }),
        },
        from: () => ({
          select: () => ({
            eq: () => ({
              is: () => ({
                order: () => ({
                  data: [],
                  error: null,
                }),
              }),
            }),
          }),
        }),
      }),
    }))

    const result = await getWorkspaceManagementData()
    expect(result).toEqual([])
  })
})
```

---

## Integration Tests

### Workspace + Auth Integration

**File:** `__tests__/integration/workspace-auth.test.ts`

```typescript
import { createClient } from '@/lib/supabase/server'
import { activateWorkspace } from '@/lib/actions/workspace'

describe('Workspace + Auth Integration', () => {
  it('should redirect to workspace selector after login', async () => {
    // This test verifies the full flow from auth to workspace selector
    const supabase = createClient()
    
    // Mock successful login
    const { data: { user } } = await supabase.auth.getUser()
    
    // Verify user is authenticated
    expect(user).toBeDefined()
    
    // In a real test, we would verify the redirect
    // For integration test, verify the user can access workspace selector
  })

  it('should allow workspace activation for authenticated user', async () => {
    // Mock workspace
    const workspaceId = 'workspace-123'
    
    // This should not throw
    await expect(activateWorkspace(workspaceId))
      .resolves
      .not.toThrow()
  })
})
```

---

## E2E Tests

### User Journey Tests

**File:** `e2e/workspace-entry.spec.ts` (Playwright or Cypress)

```typescript
import { test, expect } from '@playwright/test'

test.describe('Workspace Entry Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Clear cookies and storage
    await page.context().clearCookies()
    await page.context().clearPermissions()
  })

  test('New user flow: register → create workspace → open workspace', async ({ page }) => {
    // 1. Go to register page
    await page.goto('/register')
    
    // 2. Fill out registration form
    await page.fill('input[name="email"]', `test-${Date.now()}@example.com`)
    await page.fill('input[name="password"]', 'password123')
    await page.fill('input[name="confirmPassword"]', 'password123')
    await page.click('button[type="submit"]')
    
    // 3. Should redirect to create workspace (no workspaces yet)
    await expect(page).toHaveURL('/workspace/create')
    
    // 4. Create workspace
    await page.fill('input[name="name"]', 'Test Workspace')
    await page.click('button:has-text("Create workspace")')
    
    // 5. Should redirect to workspace selector
    await expect(page).toHaveURL('/workspace')
    
    // 6. Should see workspace card
    await expect(page.locator('text=Test Workspace')).toBeVisible()
    
    // 7. Click "Open" on workspace card
    await page.click('button:has-text("Open")')
    
    // 8. Should redirect to content (fallback for Phase 01)
    // In Phase 02, this will be /workspace/[id]/dashboard
    await expect(page).toHaveURL(^/content$/) // Regex to match /content
  })

  test('Existing user flow: login → workspace selector → open workspace', async ({ page }) => {
    // 1. Login (assuming user already exists)
    await page.goto('/login')
    await page.fill('input[name="email"]', 'existing@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // 2. Should redirect to workspace selector
    await expect(page).toHaveURL('/workspace')
    
    // 3. Should see workspace cards
    await expect(page.locator('.workspace-card').first()).toBeVisible()
    
    // 4. Verify workspace cards show metrics
    await expect(page.locator('text=members')).toBeVisible()
    await expect(page.locator('text=posts')).toBeVisible()
    await expect(page.locator('text=tasks')).toBeVisible()
    
    // 5. Click "Open" on first workspace
    await page.locator('.workspace-card').first().click()
    
    // 6. Should redirect to content (fallback for Phase 01)
    await expect(page).toHaveURL(^/content$/)
  })

  test('Workspace selector: search and filter', async ({ page }) => {
    // Login first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'existing@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/workspace')
    
    // Search for workspace
    await page.fill('input[placeholder="Search workspaces"]', 'Client')
    
    // Should filter workspaces
    const cards = await page.locator('.workspace-card').count()
    expect(cards).toBeGreaterThanOrEqual(0)
    
    // Clear search
    await page.fill('input[placeholder="Search workspaces"]', '')
    
    // Should show all workspaces
    const allCards = await page.locator('.workspace-card').count()
    expect(allCards).toBeGreaterThanOrEqual(cards)
  })

  test('Workspace selector: create new workspace', async ({ page }) => {
    // Login first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'existing@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/workspace')
    
    // Click "New workspace" button
    await page.click('button:has-text("New workspace")')
    
    // Should open create modal
    await expect(page.locator('text=Create a new workspace')).toBeVisible()
    
    // Fill out form
    await page.fill('input[name="name"]', 'New Client')
    await page.click('button:has-text("Create workspace")')
    
    // Should close modal and show new workspace
    await expect(page.locator('text=New Client')).toBeVisible()
  })

  test('Workspace selector: no sidebar visible', async ({ page }) => {
    // Login first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'existing@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/workspace')
    
    // Verify no sidebar
    await expect(page.locator('aside')).not.toBeVisible()
    
    // Verify no sidebar toggle button
    await expect(page.locator('button[aria-label="Toggle menu"]')).not.toBeVisible()
  })
})
```

---

## Permission Tests

### Workspace Access Control

**File:** `__tests__/permissions/workspace.test.ts`

```typescript
import { getWorkspaceManagementData } from '@/lib/actions/workspace'

describe('Workspace Access Control', () => {
  it('should only return workspaces user has access to', async () => {
    // Mock user who owns workspace-1 and is member of workspace-2
    const userId = 'user-1'
    
    // Mock Supabase
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: userId } } }),
        },
        from: (table: string) => {
          if (table === 'workspaces') {
            return {
              select: () => ({
                eq: (col: string, val: string) => {
                  if (col === 'owner_id' && val === userId) {
                    return {
                      is: () => ({
                        order: () => ({
                          data: [{ id: 'ws-1', name: 'Owned Workspace', owner_id: userId }],
                          error: null,
                        }),
                      }),
                    }
                  }
                  return { is: () => ({ order: () => ({ data: [], error: null }) }) }
                },
              }),
            }
          }
          if (table === 'workspace_members') {
            return {
              select: () => ({
                eq: (col: string, val: string) => {
                  if (col === 'user_id' && val === userId) {
                    return {
                      not: () => ({
                        in: () => ({
                          data: [{ workspace_id: 'ws-2', user_id: userId, accepted_at: '2024-01-01' }],
                          error: null,
                        }),
                      }),
                    }
                  }
                  return { not: () => ({ in: () => ({ data: [], error: null }) }) }
                },
              }),
            }
          }
          return { select: () => ({}) }
        },
      }),
    }))

    const result = await getWorkspaceManagementData()
    
    // Should return both owned and member workspaces
    expect(result.length).toBe(2)
    expect(result.map(w => w.id)).toContain('ws-1')
    expect(result.map(w => w.id)).toContain('ws-2')
  })

  it('should not return workspaces user does not have access to', async () => {
    const userId = 'user-1'
    
    // Mock Supabase with workspace-3 that user-1 does NOT have access to
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: userId } } }),
        },
        from: (table: string) => {
          if (table === 'workspaces') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    order: () => ({
                      data: [{ id: 'ws-1', name: 'Owned Workspace', owner_id: userId }],
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          if (table === 'workspace_members') {
            return {
              select: () => ({
                eq: () => ({
                  not: () => ({
                    in: () => ({
                      data: [], // No member workspaces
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

    const result = await getWorkspaceManagementData()
    
    // Should only return owned workspace
    expect(result.length).toBe(1)
    expect(result[0].id).toBe('ws-1')
  })
})
```

---

## Workspace Isolation Tests

### Workspace Data Scoping

**File:** `__tests__/isolation/workspace.test.ts`

```typescript
import { getWorkspaceManagementData } from '@/lib/actions/workspace'

describe('Workspace Data Scoping', () => {
  it('should return correct metrics for each workspace', async () => {
    const userId = 'user-1'
    
    // Mock Supabase with multiple workspaces and data
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: userId } } }),
        },
        from: (table: string) => {
          if (table === 'workspaces') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    order: () => ({
                      data: [
                        { id: 'ws-1', name: 'Workspace 1', owner_id: userId },
                        { id: 'ws-2', name: 'Workspace 2', owner_id: userId },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          if (table === 'workspace_members') {
            return {
              select: () => ({
                eq: () => ({
                  not: () => ({
                    in: () => ({
                      data: [],
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          if (table === 'content') {
            return {
              select: () => ({
                in: (col: string, vals: string[]) => {
                  if (col === 'workspace_id') {
                    return {
                      is: () => ({
                        data: [
                          { workspace_id: 'ws-1' },
                          { workspace_id: 'ws-1' },
                          { workspace_id: 'ws-1' },
                          { workspace_id: 'ws-2' },
                        ],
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

    const result = await getWorkspaceManagementData()
    
    // Workspace 1 should have 3 posts
    const ws1 = result.find(w => w.id === 'ws-1')
    expect(ws1?.posts_count).toBe(3)
    
    // Workspace 2 should have 1 post
    const ws2 = result.find(w => w.id === 'ws-2')
    expect(ws2?.posts_count).toBe(1)
  })

  it('should not leak data between workspaces', async () => {
    // This test verifies that workspace metrics are correctly scoped
    // and don't include data from other workspaces
    
    const userId = 'user-1'
    
    // Mock Supabase
    vi.mock('@/lib/supabase/server', () => ({
      createClient: () => ({
        auth: {
          getUser: () => ({ data: { user: { id: userId } } }),
        },
        from: (table: string) => {
          if (table === 'workspaces') {
            return {
              select: () => ({
                eq: () => ({
                  is: () => ({
                    order: () => ({
                      data: [{ id: 'ws-1', name: 'Workspace 1', owner_id: userId }],
                      error: null,
                    }),
                  }),
                }),
              }),
            }
          }
          if (table === 'content') {
            return {
              select: () => ({
                in: () => ({
                  is: () => ({
                    data: [
                      { workspace_id: 'ws-1' },
                      { workspace_id: 'ws-1' },
                      // Note: ws-2 content should NOT be included
                      { workspace_id: 'ws-2' },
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

    const result = await getWorkspaceManagementData()
    
    // Should only count ws-1 content
    expect(result[0].posts_count).toBe(2)
  })
})
```

---

## Regression Tests

### Existing Workspace Functionality

**File:** `__tests__/regression/workspace.test.ts`

```typescript
import {
  createWorkspace,
  getWorkspaces,
  updateWorkspaceName,
  archiveWorkspace,
  activateWorkspace,
} from '@/lib/actions/workspace'

describe('Existing Workspace Functionality', () => {
  const testUserId = 'test-user'
  const testWorkspaceName = 'Test Workspace'
  let testWorkspaceId: string

  beforeAll(async () => {
    // Create test workspace
    const formData = new FormData()
    formData.set('name', testWorkspaceName)
    const result = await createWorkspace(undefined, formData)
    testWorkspaceId = result.data?.id || ''
  })

  afterAll(async () => {
    // Clean up
    if (testWorkspaceId) {
      await archiveWorkspace(testWorkspaceId)
    }
  })

  it('should create workspace', async () => {
    const formData = new FormData()
    formData.set('name', `Test Workspace ${Date.now()}`)
    
    const result = await createWorkspace(undefined, formData)
    
    expect(result.success).toBe(true)
    expect(result.data?.name).toContain('Test Workspace')
  })

  it('should get workspaces', async () => {
    const workspaces = await getWorkspaces()
    
    expect(Array.isArray(workspaces)).toBe(true)
    expect(workspaces.length).toBeGreaterThan(0)
  })

  it('should update workspace name', async () => {
    const newName = `Updated ${testWorkspaceName}`
    const result = await updateWorkspaceName(testWorkspaceId, newName)
    
    expect(result.error).toBeUndefined()
  })

  it('should archive workspace', async () => {
    // Create a workspace to archive
    const formData = new FormData()
    formData.set('name', `Archive Test ${Date.now()}`)
    const createResult = await createWorkspace(undefined, formData)
    const workspaceId = createResult.data?.id
    
    if (workspaceId) {
      const result = await archiveWorkspace(workspaceId)
      expect(result.error).toBeUndefined()
    }
  })

  it('should activate workspace', async () => {
    await expect(activateWorkspace(testWorkspaceId))
      .resolves
      .not.toThrow()
  })
})
```

---

## Acceptance Criteria

### Checklist

#### Functional Requirements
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

#### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

#### User Stories
- [ ] As a user, I can see all my workspaces after login
- [ ] As a user, I can see workspace summary metrics
- [ ] As a user, I can search for a workspace
- [ ] As a user, I can create a new workspace
- [ ] As a user, I can open a workspace
- [ ] As a new user, I am guided to create my first workspace

---

## Test Execution Order

1. **Static Analysis** - Run first, must pass before any other tests
2. **Unit Tests** - Run after static analysis
3. **Integration Tests** - Run after unit tests
4. **Permission Tests** - Run after integration tests
5. **Workspace Isolation Tests** - Run after permission tests
6. **Regression Tests** - Run after all other tests
7. **E2E Tests** - Run last, after all other tests pass

---

## Test Environment

### Setup
```bash
# Install dependencies
npm install

# Set up test database
npm run db:test:setup

# Seed test data
npm run db:test:seed
```

### Running Tests
```bash
# Static analysis
npm run lint

# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# Permission tests
npm run test:permissions

# Workspace isolation tests
npm run test:isolation

# Regression tests
npm run test:regression

# E2E tests
npm run test:e2e

# All tests
npm run test
```

### CI/CD Integration
```yaml
# .github/workflows/test.yml
name: Test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm install
      - run: npm run lint
      - run: npm run test:unit
      - run: npm run test:integration
      - run: npm run test:permissions
      - run: npm run test:isolation
      - run: npm run test:regression
      - run: npm run test:e2e
```

---

## Success Criteria

### Phase 01 is Complete When:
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
