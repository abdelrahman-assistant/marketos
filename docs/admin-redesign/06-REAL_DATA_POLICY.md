# Real Data Policy

## Core Principle

**Every widget, card, and metric in the Owner Dashboard MUST display real data.**

No fake values. No placeholders. No hardcoded statistics. No demo cards.

If data doesn't exist, show a proper **empty state**.
If data is loading, show a proper **loading state**.
If data fails to load, show a proper **error state** with retry.

---

## Dashboard Widgets

### 1. KPI Cards (Dashboard)

**Widgets:**
- Total Customers
- Active Workspaces
- MRR
- Active Subscriptions
- Published Today
- Failed Jobs
- Health Score
- Content Published

**Policy for Each:**

| Widget | Data Source | Refresh Strategy | Cache | Loading | Empty | Error |
|--------|-------------|------------------|------|---------|-------|-------|
| Total Customers | `users` table count | On page load | 5 min | Skeleton | 0 | Retry button |
| Active Workspaces | `workspaces` table count (not deleted) | On page load | 5 min | Skeleton | 0 | Retry button |
| MRR | `subscriptions` sum of active amounts | On page load | 5 min | Skeleton | 0 EGP | Retry button |
| Active Subscriptions | `subscriptions` count (status = active) | On page load | 5 min | Skeleton | 0 | Retry button |
| Published Today | `publish_logs` count (status = published, today) | On page load | 5 min | Skeleton | 0 | Retry button |
| Failed Jobs | `publish_logs` count (status = failed, today) | On page load | 5 min | Skeleton | 0 | Retry button |
| Health Score | `system_health` checks | On page load | 1 min | Skeleton | N/A | Retry button |
| Content Published | `content` table count (not deleted) | On page load | 5 min | Skeleton | 0 | Retry button |

**Implementation:**
```typescript
// src/lib/actions/admin.ts
export async function getAdminOverview() {
  const supabase = createAdminClient();
  
  const [
    usersCount,
    workspacesCount,
    mrr,
    activeSubs,
    publishedToday,
    failedToday,
    contentCount,
  ] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('workspaces').select('*', { count: 'exact', head: true }).is('deleted_at', null),
    supabase.from('subscriptions').select('amount').eq('status', 'active'),
    supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('publish_logs').select('*', { count: 'exact', head: true })
      .eq('status', 'published')
      .gte('attempted_at', new Date().toISOString().split('T')[0]),
    supabase.from('publish_logs').select('*', { count: 'exact', head: true })
      .eq('status', 'failed')
      .gte('attempted_at', new Date().toISOString().split('T')[0]),
    supabase.from('content').select('*', { count: 'exact', head: true }).is('deleted_at', null),
  ]);
  
  return {
    totalUsers: usersCount.count || 0,
    activeWorkspaces: workspacesCount.count || 0,
    monthlyRevenue: mrr.data?.reduce((sum, s) => sum + (s.amount || 0), 0) || 0,
    activeSubscriptions: activeSubs.count || 0,
    totalContentPublished: contentCount.count || 0,
    publishedToday: publishedToday.count || 0,
    failedToday: failedToday.count || 0,
  };
}
```

---

### 2. Plan Distribution (Dashboard)

**Widget:** Bar chart showing distribution of active subscriptions by plan.

| Aspect | Policy |
|--------|--------|
| Data Source | `subscriptions` grouped by `plan_id`, joined with `plans` |
| Refresh | On page load |
| Cache | 5 minutes |
| Loading | Skeleton bars |
| Empty | "No active subscriptions" |
| Error | Retry button |

**Implementation:**
```typescript
// src/lib/actions/admin-subscriptions.ts
export async function getPlanDistribution() {
  const supabase = createAdminClient();
  
  const { data, error } = await supabase
    .from('subscriptions')
    .select('plan_id, plans!inner(name, price)')
    .eq('status', 'active')
    .is('deleted_at', null);
  
  if (error) throw error;
  
  const distribution = data.reduce((acc: Record<string, { count: number; name: string; price: number }>, sub) => {
    const planName = sub.plans?.name || 'Unknown';
    const planPrice = sub.plans?.price || 0;
    
    if (!acc[planName]) {
      acc[planName] = { count: 0, name: planName, price: planPrice };
    }
    acc[planName].count++;
    
    return acc;
  }, {});
  
  return Object.values(distribution).sort((a, b) => b.count - a.count);
}
```

---

### 3. Top Workspaces (Dashboard)

**Widget:** List of top 5 workspaces by activity.

| Aspect | Policy |
|--------|--------|
| Data Source | `workspaces` joined with `publish_logs` (last 30 days) |
| Refresh | On page load |
| Cache | 5 minutes |
| Loading | Skeleton list items |
| Empty | "No workspaces yet" |
| Error | Retry button |

---

### 4. Recent Activity (Dashboard)

**Widget:** Last 10 audit log entries.

| Aspect | Policy |
|--------|--------|
| Data Source | `admin_audit_logs` ordered by `created_at` desc, limit 10 |
| Refresh | On page load |
| Cache | No cache (always fresh) |
| Loading | Skeleton activity items |
| Empty | "No recent activity" |
| Error | Retry button |

---

### 5. Platform Health (Dashboard)

**Widget:** Summary cards for each service (Supabase, Cloudinary, Meta, Paymob, Resend, etc.).

| Aspect | Policy |
|--------|--------|
| Data Source | `system_health` table or direct API pings |
| Refresh | On page load + auto-refresh every 30 seconds |
| Cache | 1 minute |
| Loading | Skeleton health cards |
| Empty | Service card with "Not configured" |
| Error | Show error state with retry |

**Implementation:**
```typescript
// src/lib/actions/system-health.ts
export async function getSystemHealth() {
  const checks = [
    { name: 'Supabase', check: checkSupabase },
    { name: 'Cloudinary', check: checkCloudinary },
    { name: 'Meta', check: checkMeta },
    { name: 'Paymob', check: checkPaymob },
    { name: 'Resend', check: checkResend },
  ];
  
  const results = await Promise.all(
    checks.map(async ({ name, check }) => {
      try {
        const result = await check();
        return {
          name,
          status: result.status,
          detail: result.detail,
          latency: result.latency,
        };
      } catch (error) {
        return {
          name,
          status: 'down' as const,
          detail: error instanceof Error ? error.message : 'Unknown error',
          latency: 0,
        };
      }
    })
  );
  
  return results;
}

async function checkSupabase() {
  const start = Date.now();
  const supabase = createAdminClient();
  await supabase.from('workspaces').select('*', { head: true, count: 'exact' });
  return {
    status: 'healthy' as const,
    detail: 'Connected',
    latency: Date.now() - start,
  };
}

async function checkCloudinary() {
  const start = Date.now();
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  
  if (!apiKey || !cloudName) {
    return { status: 'unconfigured' as const, detail: 'Missing credentials', latency: 0 };
  }
  
  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/resources/image`,
      { headers: { Authorization: `Basic ${Buffer.from(`api_key:${process.env.CLOUDINARY_API_SECRET}`).toString('base64')}` } }
    );
    
    if (response.ok) {
      return { status: 'healthy' as const, detail: 'Connected', latency: Date.now() - start };
    }
    
    return { status: 'degraded' as const, detail: `HTTP ${response.status}`, latency: Date.now() - start };
  } catch (error) {
    return { status: 'down' as const, detail: 'Connection failed', latency: Date.now() - start };
  }
}
```

---

### 6. Action Center (Dashboard)

**Widget:** Quick action items (failed publishes, expiring trials, system warnings).

| Aspect | Policy |
|--------|--------|
| Data Source | Multiple: `publish_logs` (failed), `subscriptions` (expiring), `system_health` (warnings) |
| Refresh | On page load |
| Cache | No cache |
| Loading | Skeleton action items |
| Empty | Hidden (no actions to show) |
| Error | Partial render (show what works) |

---

## Customers Page Widgets

### 1. Customer List

| Aspect | Policy |
|--------|--------|
| Data Source | `users` table with joins to `workspaces`, `subscriptions` |
| Refresh | On page load, on filter change |
| Cache | No cache (paginated) |
| Loading | Skeleton table rows |
| Empty | EmptyState component with "No customers yet" |
| Error | Error card with retry button |

**Pagination:**
- Page size: 20
- Sort by: created_at desc (default)
- Filter by: search (email/name), status, plan

---

### 2. Customer Detail

**Tabs:**

| Tab | Data Source | Refresh | Cache | Loading | Empty | Error |
|-----|-------------|---------|------|---------|-------|-------|
| Profile | `users` table | On open | No | Skeleton | N/A | Retry |
| Workspaces | `workspaces` (owner_id = user.id) | On open | No | Skeleton | "No workspaces" | Retry |
| Members | `workspace_members` (user_id = user.id) | On open | No | Skeleton | "No members" | Retry |
| Subscriptions | `subscriptions` (user_id = user.id) | On open | No | Skeleton | "No subscriptions" | Retry |
| Usage | `ai_usage_logs`, `publish_logs` | On open | No | Skeleton | "No usage yet" | Retry |
| Payments | `payments` (user_id = user.id) | On open | No | Skeleton | "No payments yet" | Retry |
| Activity | `admin_audit_logs` (admin_id = user.id OR target_type = 'user' AND target_id = user.id) | On open | No | Skeleton | "No activity yet" | Retry |

---

## Billing Page Widgets

### 1. Overview Tab

| Widget | Data Source | Refresh | Cache | Loading | Empty | Error |
|--------|-------------|---------|------|---------|-------|-------|
| MRR | `subscriptions` sum of active amounts | On page load | 5 min | Skeleton | 0 EGP | Retry |
| ARR | Calculated from MRR | On page load | 5 min | Skeleton | 0 EGP | Retry |
| Total Revenue | `payments` sum of all completed | On page load | 5 min | Skeleton | 0 EGP | Retry |
| Active Subscriptions | `subscriptions` count (active) | On page load | 5 min | Skeleton | 0 | Retry |
| Churn Rate | Calculated from subscriptions | On page load | 5 min | Skeleton | 0% | Retry |
| Avg Revenue/Customer | Calculated from MRR and customers | On page load | 5 min | Skeleton | 0 EGP | Retry |
| MRR Chart | `subscriptions` grouped by day/month | On page load | 5 min | Skeleton | No data | Retry |
| Subscriptions by Plan | `subscriptions` grouped by plan | On page load | 5 min | Skeleton | No data | Retry |
| Revenue by Customer | `payments` grouped by user | On page load | 5 min | Skeleton | No data | Retry |

---

### 2. Plans Tab

| Aspect | Policy |
|--------|--------|
| Data Source | `plans` table |
| Refresh | On page load, on create/edit/delete |
| Cache | No cache |
| Loading | Skeleton table |
| Empty | EmptyState with "No plans yet" |
| Error | Error card with retry |

**CRUD Operations:**
- Create: Modal form with validation
- Read: Table with pagination
- Update: Modal form with existing values
- Delete: Confirm dialog, then archive (soft delete)

---

### 3. Subscriptions Tab

| Aspect | Policy |
|--------|--------|
| Data Source | `subscriptions` with joins to `users`, `plans` |
| Refresh | On page load, on filter change |
| Cache | No cache (paginated) |
| Loading | Skeleton table |
| Empty | EmptyState with "No subscriptions yet" |
| Error | Error card with retry |

**Actions:**
- View: Drawer with details
- Change Plan: Modal with plan selector
- Cancel: Confirm dialog
- Reactivate: Confirm dialog

---

### 4. Transactions Tab

| Aspect | Policy |
|--------|--------|
| Data Source | `payments` with joins to `users`, `subscriptions` |
| Refresh | On page load, on filter change |
| Cache | No cache (paginated) |
| Loading | Skeleton table |
| Empty | EmptyState with "No transactions yet" |
| Error | Error card with retry |

**Actions:**
- View: Drawer with details
- Refund: Confirm dialog (if supported by provider)
- Export: CSV download

---

### 5. Revenue Tab

| Aspect | Policy |
|--------|--------|
| Data Source | `payments`, `subscriptions` |
| Refresh | On page load, on filter change |
| Cache | 5 minutes |
| Loading | Skeleton charts |
| Empty | "No revenue data yet" |
| Error | Retry button |

**Charts:**
- Revenue by Day/Week/Month/Year
- Revenue by Plan
- Revenue by Customer
- Revenue by Payment Method

---

## Settings Page

All settings sections follow the same pattern:

| Aspect | Policy |
|--------|--------|
| Data Source | `system_settings`, `encrypted_secrets`, `integration_providers`, `integration_configs` |
| Refresh | On page load |
| Cache | No cache (settings rarely change) |
| Loading | Skeleton form fields |
| Empty | N/A (settings always have defaults) |
| Error | Error message with retry |

**Form Behavior:**
- Auto-save on change (for simple fields)
- Or save button (for complex configurations)
- Validation before save
- Success/error toast notifications
- Audit log entry on save

---

## Loading States

### Principles

1. **Always show loading state** — never show stale data while loading
2. **Skeleton screens** — match the layout of the real content
3. **Minimal shimmer** — subtle animation, not distracting
4. **Consistent duration** — minimum 500ms to prevent flash

### Implementation

```typescript
// Skeleton component
function Skeleton({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-[var(--color-surface-secondary)] rounded-[var(--radius-md)] ${className}`} />
  );
}

// SkeletonCard for stat cards
function SkeletonCard() {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-[var(--radius-md)]" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
        </div>
      </div>
    </Card>
  );
}

// SkeletonTable for tables
function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <Card padding={false}>
      <div className="divide-y divide-[var(--color-border)]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16 ml-auto" />
          </div>
        ))}
      </div>
    </Card>
  );
}
```

---

## Empty States

### Principles

1. **Clear message** — explain what's empty and why
2. **Helpful action** — provide a way to create data if possible
3. **Consistent icon** — use relevant icon from the page
4. **Minimal text** — short, actionable message

### Implementation

```typescript
// EmptyState component
function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card>
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Icon className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
        <p className="text-sm font-medium text-[var(--color-text-primary)]">{title}</p>
        <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-xs">{description}</p>
        {actionLabel && onAction && (
          <Button onClick={onAction} className="mt-4">
            {actionLabel}
          </Button>
        )}
      </div>
    </Card>
  );
}

// Usage examples
// No customers
<EmptyState
  icon={Users}
  title="No customers yet"
  description="Customers will appear here once users register."
/>

// No workspaces for a customer
<EmptyState
  icon={Building2}
  title="No workspaces"
  description="This customer hasn't created any workspaces yet."
  actionLabel="Create Workspace"
  onAction={() => setShowCreateWorkspace(true)}
/>

// No payments
<EmptyState
  icon={CreditCard}
  title="No payments yet"
  description="Payments will appear here once transactions are processed."
/>
```

---

## Error States

### Principles

1. **Clear error message** — explain what went wrong
2. **Retry option** — always provide a way to retry
3. **Non-blocking** — show error inline, not full-page
4. **Actionable** — if user can fix it, tell them how

### Implementation

```typescript
// ErrorCard component
function ErrorCard({
  error,
  onRetry,
  retryLabel = 'Retry',
}: {
  error: string;
  onRetry: () => void;
  retryLabel?: string;
}) {
  return (
    <Card>
      <div className="flex items-center gap-3 p-4">
        <AlertCircle className="h-5 w-5 text-[var(--color-danger)] shrink-0" />
        <p className="text-sm text-[var(--color-danger)] flex-1">{error}</p>
        <Button variant="ghost" onClick={onRetry} className="shrink-0">
          {retryLabel}
        </Button>
      </div>
    </Card>
  );
}

// Usage in page
if (error) {
  return (
    <ErrorCard
      error={error}
      onRetry={fetchData}
    />
  );
}
```

---

## Caching Strategy

### Cache Levels

1. **No Cache** — Always fresh (audit logs, recent activity)
2. **Short Cache (1-5 min)** — KPIs, overview data
3. **Medium Cache (5-15 min)** — Charts, aggregations
4. **Long Cache (15-60 min)** — Settings, configuration

### Implementation

```typescript
// Simple in-memory cache with TTL
class DataCache<T> {
  private data: Map<string, { value: T; expiresAt: number }> = new Map();
  private ttl: number;
  
  constructor(ttl: number = 300000) {  // 5 minutes default
    this.ttl = ttl;
  }
  
  get(key: string): T | undefined {
    const entry = this.data.get(key);
    if (!entry) return undefined;
    
    if (entry.expiresAt < Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    
    return entry.value;
  }
  
  set(key: string, value: T): void {
    this.data.set(key, {
      value,
      expiresAt: Date.now() + this.ttl,
    });
  }
  
  delete(key: string): void {
    this.data.delete(key);
  }
  
  clear(): void {
    this.data.clear();
  }
}

// Usage
const overviewCache = new DataCache<AdminOverview>(300000); // 5 min
const settingsCache = new DataCache<Record<string, unknown>>(900000); // 15 min
```

---

## Retry Strategy

### Automatic Retry

For transient errors (network issues), implement automatic retry:

```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    delay?: number;
    backoff?: boolean;
  } = {}
): Promise<T> {
  const { maxRetries = 3, delay = 1000, backoff = true } = options;
  
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxRetries) {
        const waitTime = backoff ? delay * Math.pow(2, attempt) : delay;
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }
  
  throw lastError;
}

// Usage
const data = await withRetry(() => getAdminOverview(), {
  maxRetries: 3,
  delay: 1000,
  backoff: true,
});
```

### Manual Retry

For non-transient errors (invalid data, etc.), require manual retry:

```typescript
// In component
const [error, setError] = useState<string | null>(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  try {
    const data = await getData();
    setData(data);
  } catch (e) {
    setError(e instanceof Error ? e.message : 'Failed to load');
  } finally {
    setLoading(false);
  }
};

// In render
{error && (
  <ErrorCard error={error} onRetry={fetchData} />
)}
```

---

## Audit Logging

**Every data fetch error MUST be logged in audit logs:**

```typescript
// In server actions
try {
  const data = await supabase.from('table').select('*');
  return data;
} catch (error) {
  await AuditService.logError(
    supabase,
    'fetch_table',
    'table',
    null,
    error,
    { query: 'select * from table' },
    userId
  );
  throw error;
}
```

---

## Success Criteria

Real Data Policy is implemented correctly when:

1. ✅ No fake values anywhere in the dashboard
2. ✅ No hardcoded statistics
3. ✅ No placeholder data
4. ✅ Every widget has a defined data source
5. ✅ Every widget has loading, empty, and error states
6. ✅ All errors are logged in audit logs
7. ✅ All errors have a retry mechanism
8. ✅ Caching strategy is documented and implemented
9. ✅ Data is always fresh when needed
10. ✅ Empty states are helpful and actionable
