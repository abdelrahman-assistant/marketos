# Page Mapping: Current → New (4-Page Architecture)

This document maps every existing Owner Dashboard page to its new location in the **4-page MVP architecture**.

---

## Mapping Summary

| Current Page | New Location | Migration Type | Reason |
|--------------|--------------|----------------|--------|
| `/owner` (Overview) | `/owner` (Dashboard) | Merged | Platform overview data |
| `/owner/analytics` | `/owner` (Dashboard) | Merged | Analytics data belongs in overview |
| `/owner/system-health` | `/owner` (Dashboard) | Merged | Health summary in overview |
| `/owner/users` | `/owner/customers` | Merged | Users are customers |
| `/owner/workspaces` | `/owner/customers` | Merged | Workspaces belong to customers |
| `/owner/members` | `/owner/customers` | Merged | Members belong to customer workspaces |
| `/owner/subscriptions` | `/owner/customers` + `/owner/billing` | Split | Customer view in Customers, all in Billing |
| `/owner/payments` | `/owner/customers` + `/owner/billing` | Split | Customer view in Customers, all in Billing |
| `/owner/plans` | `/owner/billing` | Moved | Plans are billing configuration |
| `/owner/publishing` | **Future Pages** | Postponed | Core product, but not MVP |
| `/owner/publishing/queue` | **Future Pages** | Postponed | Part of Publishing |
| `/owner/publishing/history` | **Future Pages** | Postponed | Part of Publishing |
| `/owner/publishing/webhooks` | **Future Pages** | Postponed | Part of Publishing |
| `/owner/ai-usage` | **Future Pages** | Postponed | Advanced monitoring |
| `/owner/audit-logs` | **Future Pages** | Postponed | Full history (recent in Dashboard) |
| `/owner/feature-flags` | `/owner/settings` | Moved | Configuration belongs in Settings |
| `/owner/content` | **Future Pages** | Postponed | Content management |
| `/owner/support` | **Future Pages** | Postponed | Customer support |
| `/owner/settings` | `/owner/settings` | Expanded | All configuration |

---

## Detailed Mapping

### 1. Dashboard (`/owner`)

**Current pages merged into Dashboard:**

| Current | What Moves | New Location | Notes |
|---------|------------|--------------|-------|
| Overview | KPI cards, Plan Distribution, Top Workspaces, Action Center, Insights | Dashboard main | All existing content |
| Analytics | Published Posts, Failed Posts, Active Platforms | Dashboard → Stats section | Merged into KPIs |
| System Health | Service status cards | Dashboard → Health Score section | Summary only |
| Audit Logs | Recent activity (last 10) | Dashboard → Recent Activity | Limited to 10 most recent |
| Publishing | Published Today, Failed Jobs | Dashboard → KPIs | Today's stats only |

**Why?**
- Dashboard should be the single source of truth for platform health
- All data is read-only and aggregated
- No CRUD operations needed
- Owner gets full overview without navigation

---

### 2. Customers (`/owner/customers`)

**Current pages merged into Customers:**

| Current | What Moves | New Location | Notes |
|---------|------------|--------------|-------|
| Users | User list, search, filter, suspend/unsuspend | Customers → List view | Each user is a customer |
| Workspaces | Workspace list, create, edit, suspend, archive | Customers → Detail → Workspaces tab | Workspaces belong to customers |
| Members | Member list, change role, remove, suspend | Customers → Detail → Members tab | Members belong to workspaces |
| Subscriptions | Subscription list (per customer) | Customers → Detail → Subscriptions tab | Customer's subscriptions |
| Payments | Payment history (per customer) | Customers → Detail → Payments tab | Customer's payments |

**New Customer Detail Tabs:**

```
Customer Detail
├── Profile      → from Users
├── Workspaces  → from Workspaces
├── Members     → from Members
├── Subscriptions → from Subscriptions
├── Usage       → NEW (AI, publishing, storage)
└── Activity    → NEW (timeline of all actions)
```

**Why?**
- A customer is the atomic unit of the business
- All customer-related data should be accessible from one place
- Eliminates need to navigate between 5 different pages
- Reduces cognitive load: "Where do I find customer X's subscription?" → Customers page

**Data Model:**
```typescript
// Customer = User + their Workspaces + their Members + their Subscriptions + their Payments
interface Customer {
  id: string
  email: string
  name: string
  status: 'active' | 'suspended'
  workspaces: Workspace[]
  members: Member[]  // Across all workspaces
  subscriptions: Subscription[]
  payments: Payment[]
  usage: {
    aiGenerations: number
    publishedPosts: number
    storageUsed: number
  }
  activity: ActivityLog[]
  createdAt: string
  updatedAt: string
}
```

---

### 3. Billing (`/owner/billing`)

**Current pages merged into Billing:**

| Current | What Moves | New Location | Notes |
|---------|------------|--------------|-------|
| Plans | Plan list, create, edit, archive | Billing → Plans tab | Pricing configuration |
| Subscriptions | All subscriptions | Billing → Subscriptions tab | Full subscription list |
| Payments | All payments | Billing → Transactions tab | Full payment history |

**New Billing Tabs:**

```
Billing
├── Overview    → MRR, ARR, Revenue, Churn, etc.
├── Plans       → from Plans page
├── Subscriptions → from Subscriptions page
├── Transactions → from Payments page
└── Revenue     → NEW (analytics by plan, customer, time)
```

**Why?**
- All financial data belongs together
- Plans define what can be sold
- Subscriptions track who bought what
- Payments track the money
- Revenue provides insights
- Eliminates need to navigate between 3 pages

**Data Model:**
```typescript
// Billing is about money, not customers
interface BillingOverview {
  mrr: number
  arr: number
  totalRevenue: number
  activeSubscriptions: number
  churnRate: number
  avgRevenuePerCustomer: number
}
```

---

### 4. Settings (`/owner/settings`)

**Current pages merged into Settings:**

| Current | What Moves | New Location | Notes |
|---------|------------|--------------|-------|
| Settings | General settings, Paymob config | Settings → General, Integrations → Payments | Expanded |
| Feature Flags | Feature flag list | Settings → Feature Flags | Moved from Monitoring |

**New Settings Sections:**

See `04-SETTINGS_ARCHITECTURE.md` for complete structure.

**Key additions:**
- All provider configurations (Paymob, Stripe, Meta, TikTok, OpenAI, Cloudinary, etc.)
- Encrypted secrets storage
- Integration health checks
- Provider priority and fallback
- Environment variable fallback

**Why?**
- Settings is the Operating System of MarketOS
- After deployment, NO code changes should be needed for configuration
- Single source of truth for all platform behavior

---

## Future Pages

**Pages postponed to Post-MVP:**

| Page | Current Location | Future Location | Reason |
|------|------------------|-----------------|--------|
| Publishing | `/owner/publishing` | Future Pages | Core product, but not required for MVP operation |
| Publishing/Queue | `/owner/publishing/queue` | Future Pages | Part of Publishing |
| Publishing/History | `/owner/publishing/history` | Future Pages | Part of Publishing |
| Publishing/Webhooks | `/owner/publishing/webhooks` | Future Pages | Part of Publishing |
| Analytics | `/owner/analytics` | Future Pages | Advanced insights, summary in Dashboard |
| Support | `/owner/support` | Future Pages | Customer support, not platform operation |
| Audit Logs | `/owner/audit-logs` | Future Pages | Full history, recent activity in Dashboard |
| AI Usage | `/owner/ai-usage` | Future Pages | Detailed tracking, summary in Customers |
| System Health | `/owner/system-health` | Future Pages | Detailed status, summary in Dashboard |
| Content | `/owner/content` | Future Pages | Content management, accessible via Customers |
| Members | `/owner/members` | Future Pages | Standalone, but in Customers |

**Implementation Rule:**
- These pages remain functional and accessible via direct URL
- They are NOT in the sidebar navigation
- They are NOT worked on during MVP
- They are documented in `07-FUTURE_PAGES.md`

---

## URL Strategy

### New URLs (MVP)

```
/owner                    → Dashboard
/owner/customers          → Customers (list)
/owner/customers/[id]     → Customer Detail (with tabs)
/owner/billing            → Billing (with tabs)
/owner/settings            → Settings (with nested navigation)
```

### Old URLs (Redirects)

```
/owner/analytics          → /owner (Dashboard)
/owner/system-health      → /owner (Dashboard)
/owner/users              → /owner/customers
/owner/workspaces          → /owner/customers
/owner/members            → /owner/customers
/owner/subscriptions      → /owner/billing?tab=subscriptions
/owner/payments           → /owner/billing?tab=transactions
/owner/plans              → /owner/billing?tab=plans
/owner/feature-flags      → /owner/settings?section=feature-flags
/owner/settings           → /owner/settings (same, but expanded)
```

### Future URLs (Post-MVP)

These URLs remain as-is but are not in navigation:
```
/owner/publishing
/owner/publishing/queue
/owner/publishing/history
/owner/publishing/webhooks
/owner/ai-usage
/owner/audit-logs
/owner/support
/owner/content
```

---

## Implementation Decisions

### Decision 1: Customers vs Users

**Problem:** Current `/owner/users` page shows platform users. But a "customer" might have multiple users (workspace members).

**Solution:** 
- In MVP, treat each platform user as a customer
- Each customer can have multiple workspaces
- Each workspace can have multiple members (other users)
- Future: Add "Organization" concept for multi-user customers

### Decision 2: Subscriptions in Both Customers and Billing

**Problem:** Subscriptions belong to customers (in Customers) but also need a global view (in Billing).

**Solution:**
- Customers page: Shows subscriptions for a specific customer
- Billing page: Shows all subscriptions across all customers
- Both use the same underlying data

### Decision 3: Payments in Both Customers and Billing

**Problem:** Same as subscriptions — payments belong to customers but need global view.

**Solution:**
- Customers page: Shows payments for a specific customer
- Billing page: Shows all payments across all customers
- Both use the same underlying data

### Decision 4: Feature Flags in Settings

**Problem:** Feature Flags was a standalone page in Monitoring.

**Solution:**
- Feature Flags are configuration, not monitoring
- Moved to Settings → Feature Flags section
- Quick toggle still available in Monitoring (Future Pages)

---

## Component Reusability

### Shared Components

1. **DataTable**: Reusable table with sorting, filtering, pagination
2. **StatCard**: Consistent stat card display
3. **FilterBar**: Standardized filter controls
4. **TabNavigation**: Generic tab component
5. **Drawer**: Already exists, reuse for detail views
6. **ConfirmDialog**: Already exists, reuse for confirmations

### Page-Specific Components

Each page maintains its own specific components, co-located with the page.

---

## Data Flow Changes

No changes to underlying data fetching. All existing server actions remain the same.

**New requirement:** Customer detail page needs to aggregate data from multiple sources:
- User data from `users` table
- Workspace data from `workspaces` table
- Member data from `workspace_members` table
- Subscription data from `subscriptions` table
- Payment data from `payments` table

**Solution:** Create a new `getCustomerDetail(customerId)` server action that joins all this data.
