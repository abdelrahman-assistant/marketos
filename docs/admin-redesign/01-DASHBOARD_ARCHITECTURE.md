# Owner Dashboard Redesign — Information Architecture

## Executive Summary

**The Owner Dashboard is a control center, not an application.**

The current MarketOS Owner Dashboard has **17 pages** across 6 navigation sections. This violates the principle of **minimum operational complexity**. The owner should operate the entire SaaS from the fewest pages possible.

**New Architecture: 4 Pages Only**

```
Owner Dashboard
├── Dashboard      → Platform overview (KPIs, health, activity)
├── Customers      → Customer Management Center (users, workspaces, members, subscriptions, usage, payments)
├── Billing        → Money Management Center (plans, subscriptions, transactions, revenue)
└── Settings       → Operating System (ALL configuration, integrations, providers, secrets)

Future Pages (documented, not implemented)
├── Publishing
├── Analytics
├── Support
├── Audit Logs
├── AI Usage
├── System Health
├── Feature Flags
├── Content
├── Members
└── Reports
```

**Reduction: 17 pages → 4 pages** (76% reduction in navigation complexity)

---

## Current State Analysis

### Navigation Structure (OwnerSidebar.tsx)

| Section | Pages | Count |
|---------|-------|-------|
| Platform | Overview, Analytics | 2 |
| Operations | Users, Members, Workspaces, Content, Publishing | 5 |
| Business | Plans, Subscriptions, Payments | 3 |
| Monitoring | AI Usage, Audit Logs, Feature Flags, System Health | 4 |
| Support | Support | 1 |
| Settings | Settings | 1 |
| **Total** | | **16+** |

*Note: Publishing has 4 sub-pages (dashboard, queue, history, webhooks)*

### Key Problems

1. **Too Many Pages**: 16+ navigation items = cognitive overload
2. **Fragmented Customer Data**: Users, Workspaces, Members, Subscriptions, Payments are all about customers but split across 5+ pages
3. **Fragmented Money Data**: Plans, Subscriptions, Payments are all about billing but split across 3 pages
4. **Hardcoded Providers**: Paymob, Meta, Cloudinary hardcoded in code — switching requires code changes
5. **No Single Source of Truth**: Configuration scattered across code, DB, and env vars
6. **Redundant Pages**: Publishing split across 4 pages; Monitoring split across 4 pages

---

## New Information Architecture

### Principle: Minimum Operational Complexity

Every page must save the owner time. If it doesn't, it doesn't belong in MVP.

**4 Pages Only:**

### 1. Dashboard (`/owner`)

**Purpose**: Real-time platform overview — the first thing you see when you log in.

**Responsibilities**:
- **KPI Cards** (all real data, no placeholders):
  - Total Customers
  - Active Workspaces
  - MRR (Monthly Recurring Revenue)
  - Active Subscriptions
  - Published Today
  - Failed Jobs
  - Health Score
  - Content Published
- **Plan Distribution** chart
- **Top Workspaces** by activity
- **Recent Critical Activity** (from audit logs — last 10 actions)
- **Platform Health** summary (healthy/degraded/down counts)
- **Action Center** (failed publishes, expiring trials, system warnings)
- **Insights** (auto-generated from data)

**Data Sources**:
- `getAdminOverview()` → real user/workspace/content counts
- `getSystemHealth()` → service status
- `getSubscriptionStats()` → subscription counts
- `admin_audit_logs` → recent activity (limited to 10)
- `publish_logs` → today's publishing stats

**Why This Page Exists**: Owner needs a single glance to understand platform health. All data is read-only and aggregated.

---

### 2. Customers (`/owner/customers`)

**Purpose**: Customer Management Center — EVERYTHING related to a customer in one place.

**This is the most important consolidation.** Currently, customer data is split across Users, Workspaces, Members, Subscriptions, and Payments pages.

**Responsibilities**:

#### Customer List View
- Searchable, filterable, sortable list of all customers
- Each customer card shows:
  - Customer name/email
  - Workspace count
  - Active subscriptions
  - Total payments
  - Last activity
  - Status (active/suspended)
- Click customer → Customer Detail View

#### Customer Detail View (Drawer or Page)
**Tabs within Customer Detail:**

**Profile Tab**
- Basic info: name, email, phone, company
- Account status: active/suspended
- Created date, last login
- Actions: Edit, Suspend, Unsuspend, Delete

**Workspaces Tab**
- List all workspaces owned by this customer
- For each workspace:
  - Name, plan, status
  - Member count
  - Content count
  - Last activity
- Actions: View workspace, Edit workspace, Suspend workspace
- Create new workspace for this customer

**Members Tab**
- List all members across all this customer's workspaces
- For each member:
  - Email, name, role (owner/editor/viewer)
  - Workspace
  - Status (accepted/pending)
  - Last activity
- Actions: View member, Change role, Remove, Suspend
- Invite new member to any workspace

**Subscriptions Tab**
- List all subscriptions for this customer
- For each subscription:
  - Plan name, amount, status (active/trial/canceled/expired)
  - Started date, expires date
  - Payment method
  - Billing cycle
- Actions: View subscription, Change plan, Cancel, Reactivate
- Create new subscription

**Usage Tab**
- AI usage: total generations, today, this month
- Publishing: total posts, published, failed
- Storage: total usage
- Per-workspace breakdown

**Payments Tab**
- List all payment transactions for this customer
- For each payment:
  - Amount, currency, status
  - Date, payment method
  - Invoice number
  - Subscription
- Actions: View payment, Refund (if applicable)
- Export: CSV for this customer

**Activity Tab**
- Timeline of all customer actions:
  - Logins, workspace creation, publishing, payments
  - Sorted by date, newest first
  - Filterable by type

**Why This Page Exists**: A customer is the atomic unit of the business. All customer-related data belongs together. This eliminates the need to navigate between Users, Workspaces, Members, Subscriptions, and Payments pages.

---

### 3. Billing (`/owner/billing`)

**Purpose**: Money Management Center — EVERYTHING related to revenue in one place.

**Responsibilities**:

#### Overview Tab
- **KPIs**:
  - MRR, ARR
  - Total Revenue (all time)
  - Active Subscriptions
  - Churn Rate
  - Average Revenue Per Customer
- **Charts**: MRR over time, Subscriptions by plan, Revenue by customer
- **Recent Transactions**: Last 20 payments

#### Plans Tab
- List all subscription plans
- For each plan:
  - Name, price, billing cycle
  - Trial days
  - Features included
  - Active subscribers count
  - Sort order
- Actions: Create plan, Edit plan, Archive plan, Restore plan
- Plan comparison view

#### Subscriptions Tab
- List all subscriptions across all customers
- Filter by: customer, plan, status, date range
- For each subscription:
  - Customer name/email
  - Plan, amount, status
  - Started, expires, canceled dates
  - Payment method
- Actions: View details, Change plan, Cancel, Reactivate
- Bulk actions: Cancel selected, Reactivate selected
- Export: CSV

#### Transactions Tab
- List all payment transactions
- Filter by: customer, plan, status, date range, amount
- For each transaction:
  - Customer, amount, currency, status
  - Date, payment method, provider
  - Subscription, invoice number
  - Fee breakdown (if applicable)
- Actions: View details, Refund
- Export: CSV
- Reconciliation: Mark as reconciled

#### Revenue Tab
- Revenue by day/week/month/year
- Revenue by plan
- Revenue by customer
- Revenue by payment method
- Revenue by country (if available)
- Export: CSV

**Why This Page Exists**: Money is the lifeblood of the business. All financial data belongs together. This eliminates the need to navigate between Plans, Subscriptions, and Payments pages.

---

### 4. Settings (`/owner/settings`)

**Purpose**: The Operating System of MarketOS — EVERYTHING configurable in one place.

**This is the most critical page.** After production deployment, the founder should NEVER modify code to change providers, integrations, or configuration.

**Responsibilities**:

See `04-SETTINGS_ARCHITECTURE.md` for complete details.

**Key Principle**: If it's configurable, it's in Settings. If it's a secret, it's encrypted. If it's not in the database, it falls back to encrypted secrets, then environment variables, then error.

**Why This Page Exists**: Configuration should never require code changes. This is the single source of truth for all platform behavior.

---

## Why Pages Were Consolidated

| Old Pages | New Page | Reason |
|-----------|----------|--------|
| Overview, Analytics, System Health | Dashboard | All read-only platform overview data belongs together |
| Users, Workspaces, Members, Subscriptions (customer view), Payments (customer view) | Customers | All customer-related data belongs together |
| Plans, Subscriptions (all), Payments (all) | Billing | All money-related data belongs together |
| Settings + all hardcoded configs | Settings | All configuration belongs together |

---

## Future Pages

Pages that are **documented but NOT in MVP navigation**:

| Page | Reason for Postponing | Business Value | Priority |
|------|----------------------|----------------|----------|
| Publishing | Core product feature, but can be accessed via direct URL | High | Post-MVP Phase 1 |
| Analytics | Advanced insights, not required for operation | Medium | Post-MVP Phase 2 |
| Support | Customer support, not required for platform operation | Medium | Post-MVP Phase 2 |
| Audit Logs | Full audit history, recent activity shown in Dashboard | Medium | Post-MVP Phase 2 |
| AI Usage | Detailed AI tracking, summary shown in Customers | Low | Post-MVP Phase 3 |
| System Health | Detailed service status, summary shown in Dashboard | Low | Post-MVP Phase 3 |
| Feature Flags | Standalone page, but also in Settings | Low | Post-MVP Phase 3 |
| Content | Content management, can be accessed via Customers | Low | Post-MVP Phase 3 |
| Members | Standalone member management, but in Customers | Low | Post-MVP Phase 3 |
| Reports | Advanced reporting | Low | Post-MVP Phase 4 |
| Notifications | Notification management | Low | Post-MVP Phase 4 |
| Automation | Automation rules | Low | Post-MVP Phase 4 |
| Campaigns | Campaign management | Low | Post-MVP Phase 4 |

These pages:
- Remain functional and accessible via direct URL
- Are NOT in the sidebar navigation
- Are documented in `07-FUTURE_PAGES.md`
- Have NO implementation work in MVP

---

## Navigation Redesign

### New Sidebar Structure

```
MarketOS
├── Dashboard
├── Customers
├── Billing
└── Settings

─────────────────────
Future Pages
├── Publishing
├── Analytics
├── Support
├── Audit Logs
├── AI Usage
├── System Health
├── Feature Flags
├── Content
├── Members
├── Reports
├── Notifications
└── Automation
```

**4 items in main navigation** (down from 16+)
**1 collapsed section** for Future Pages (roadmap visibility)

---

## Responsibility Matrix

| Page | Read | Create | Update | Delete | Export |
|------|------|--------|--------|--------|--------|
| Dashboard | ✅ | ❌ | ❌ | ❌ | ❌ |
| Customers | ✅ | ✅ | ✅ | ✅ | ✅ |
| Billing | ✅ | ✅ | ✅ | ✅ | ✅ |
| Settings | ✅ | ✅ | ✅ | ✅ | ❌ |

---

## Implementation Priority

### Phase 1: Core Structure (MVP)
1. Create new 4-page navigation (OwnerSidebar.tsx)
2. Build Dashboard page (merge Overview + Analytics + System Health)
3. Build Customers page (merge Users + Workspaces + Members + Subscriptions + Payments)
4. Build Billing page (merge Plans + Subscriptions + Payments)
5. Build Settings page (expanded configuration hub)

### Phase 2: Data Migration
1. Migrate all hardcoded values to database settings
2. Create encrypted secrets storage
3. Implement provider abstraction layer
4. Update all server actions to use Settings

### Phase 3: Polish
1. Add loading, empty, error states
2. Accessibility audit
3. Mobile responsiveness
4. Performance optimization

---

## Success Criteria

The Owner Dashboard is complete when:

1. ✅ Only 4 pages in main navigation
2. ✅ All customer data accessible from Customers page
3. ✅ All financial data accessible from Billing page
4. ✅ All configuration accessible from Settings page
5. ✅ No hardcoded provider values in code
6. ✅ Switching providers requires only Settings changes
7. ✅ All data is real (no fake values, no placeholders)
8. ✅ Every page justifies its existence (saves owner time)
