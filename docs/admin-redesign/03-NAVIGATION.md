# Navigation Design

## New Sidebar Structure

**Only 4 pages in main navigation.** The sidebar is now a control center, not a sitemap.

```typescript
// OwnerSidebar.tsx - New Navigation Structure

const navSections: NavSection[] = [
  {
    title: 'Control Center',
    items: [
      { href: '/owner', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/owner/customers', label: 'Customers', icon: Users },
      { href: '/owner/billing', label: 'Billing', icon: DollarSign },
      { href: '/owner/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    title: 'Future Pages',
    items: [
      { href: '/owner/publishing', label: 'Publishing', icon: Send },
      { href: '/owner/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/owner/support', label: 'Support', icon: LifeBuoy },
      { href: '/owner/audit-logs', label: 'Audit Logs', icon: ScrollText },
      { href: '/owner/ai-usage', label: 'AI Usage', icon: Cpu },
      { href: '/owner/system-health', label: 'System Health', icon: HeartPulse },
      { href: '/owner/content', label: 'Content', icon: FileText },
      { href: '/owner/reports', label: 'Reports', icon: FileText },
      { href: '/owner/notifications', label: 'Notifications', icon: Bell },
      { href: '/owner/automation', label: 'Automation', icon: Zap },
    ],
  },
]
```

---

## Visual Design

### Sidebar Layout

```
┌─────────────────────────────────────┐
│  M  MarketOS                          │
│     Platform Owner                    │
├─────────────────────────────────────┤
│                                         │
│  CONTROL CENTER                       │
│  📊 Dashboard                         │
│  👥 Customers                          │
│  💰 Billing                            │
│  ⚙️  Settings                          │
│                                         │
├─────────────────────────────────────┤
│  🔮 Future Pages                      │
│     📤 Publishing                      │
│     📈 Analytics                       │
│     🎧 Support                          │
│     📜 Audit Logs                      │
│     🤖 AI Usage                        │
│     ❤️  System Health                  │
│     📄 Content                         │
│     📊 Reports                         │
│     🔔 Notifications                   │
│     ⚡ Automation                       │
│                                         │
├─────────────────────────────────────┤
│  🌓 Light mode                        │
│  ↩️  Back to workspace                 │
│  ⬅️  Sign out                          │
└─────────────────────────────────────┘
```

### Key Design Changes

1. **Control Center section**: Contains the 4 MVP pages
2. **Future Pages section**: Collapsed by default, expandable to show roadmap
3. **No nested navigation**: Each main page handles its own internal navigation (tabs)

---

## Section Organization

### Control Center (Primary Navigation)

| Icon | Label | Route | Purpose |
|------|-------|-------|---------|
| 📊 | Dashboard | `/owner` | Platform overview |
| 👥 | Customers | `/owner/customers` | Customer management |
| 💰 | Billing | `/owner/billing` | Revenue management |
| ⚙️ | Settings | `/owner/settings` | Platform configuration |

### Future Pages (Roadmap Visibility)

| Icon | Label | Route | Priority |
|------|-------|-------|----------|
| 📤 | Publishing | `/owner/publishing` | Phase 1 |
| 📈 | Analytics | `/owner/analytics` | Phase 2 |
| 🎧 | Support | `/owner/support` | Phase 2 |
| 📜 | Audit Logs | `/owner/audit-logs` | Phase 2 |
| 🤖 | AI Usage | `/owner/ai-usage` | Phase 3 |
| ❤️ | System Health | `/owner/system-health` | Phase 3 |
| 📄 | Content | `/owner/content` | Phase 3 |
| 📊 | Reports | `/owner/reports` | Phase 4 |
| 🔔 | Notifications | `/owner/notifications` | Phase 4 |
| ⚡ | Automation | `/owner/automation` | Phase 4 |

---

## Tab Navigation (Within Pages)

Each main page uses **internal tabs** for sub-navigation:

### Dashboard (`/owner`)

**No tabs** — Single scrollable page with all overview data.

### Customers (`/owner/customers`)

```
┌─────────────────────────────────────────────────────────┐
│  👥 Customers                                    [+ New] │
├─────────────────────────────────────────────────────────┤
│  Search...    Filter: All ▼    Sort: Name ▼                │
├─────────────────────────────────────────────────────────┤
│  [Customer list table]                                   │
│                                                         │
└─────────────────────────────────────────────────────────┘

[Click customer → Customer Detail Drawer]

Customer Detail Drawer:
├── Profile
├── Workspaces
├── Members
├── Subscriptions
├── Usage
└── Activity
```

### Billing (`/owner/billing`)

```
┌─────────────────────────────────────────────────────────┐
│  💰 Billing                                              │
├─────────────────────────────────────────────────────────┤
│  Overview    Plans    Subscriptions    Transactions    │
├─────────────────────────────────────────────────────────┤
│  [Tab content area]                                    │
└─────────────────────────────────────────────────────────┘
```

**Tabs:**
- **Overview**: MRR, ARR, Revenue, Churn, etc.
- **Plans**: Plan management
- **Subscriptions**: All subscriptions
- **Transactions**: All payments
- **Revenue**: Analytics

### Settings (`/owner/settings`)

```
┌─────────────────────────────────────────────────────────┐
│  ⚙️  Settings                                             │
├─────────────────────────────────────────────────────────┤
│  General    Platform    Branding    Integrations    ...   │
├─────────────────────────────────────────────────────────┤
│  [Settings section content]                             │
└─────────────────────────────────────────────────────────┘
```

**Sections (vertical navigation within Settings):**
- General
- Platform
- Branding
- Integrations (with sub-sections for each provider type)
- Monitoring
- Security
- Feature Flags
- Backups
- Danger Zone

---

## URL Handling

### Main Pages

```
/owner                    → Dashboard (no tabs)
/owner/customers          → Customers list
/owner/customers/[id]     → Customer detail (optional, could use drawer)
/owner/billing            → Billing (default: Overview tab)
/owner/billing?tab=plans  → Billing → Plans tab
/owner/billing?tab=subscriptions → Billing → Subscriptions tab
/owner/billing?tab=transactions → Billing → Transactions tab
/owner/billing?tab=revenue → Billing → Revenue tab
/owner/settings            → Settings (default: General section)
/owner/settings?section=integrations → Settings → Integrations
```

### Tab Parameter Strategy

- **Billing**: Uses `?tab=` query parameter
- **Settings**: Uses `?section=` query parameter (or hash-based `#integrations`)
- **Customers**: No tabs on list page; detail uses drawer with internal tabs

### Old URL Redirects

```typescript
// In middleware or page components
const oldToNew: Record<string, string> = {
  '/owner/analytics': '/owner',
  '/owner/system-health': '/owner',
  '/owner/users': '/owner/customers',
  '/owner/workspaces': '/owner/customers',
  '/owner/members': '/owner/customers',
  '/owner/subscriptions': '/owner/billing?tab=subscriptions',
  '/owner/payments': '/owner/billing?tab=transactions',
  '/owner/plans': '/owner/billing?tab=plans',
  '/owner/feature-flags': '/owner/settings?section=feature-flags',
}
```

---

## Accessibility

### Keyboard Navigation

- **Sidebar**: Arrow keys navigate between items, Enter selects
- **Tabs**: Arrow keys navigate between tabs, Enter selects
- **Tables**: Tab moves between interactive elements
- **Drawers**: Focus traps within drawer, Escape closes

### ARIA Attributes

```typescript
// Sidebar items
<Link
  href={item.href}
  aria-current={isActive ? 'page' : undefined}
  aria-label={item.label}
>

// Tab items
<button
  aria-selected={activeTab === tab.key}
  aria-controls={`tab-panel-${tab.key}`}
  id={`tab-${tab.key}`}
  role="tab"
>

// Tab panels
<div
  id={`tab-panel-${tab.key}`}
  aria-labelledby={`tab-${tab.key}`}
  role="tabpanel"
  hidden={activeTab !== tab.key}
>
```

### Focus Management

- Sidebar open on mobile → focus moves to first item
- Tab change → focus moves to tab panel content
- Drawer open → focus traps within drawer
- Dialog open → focus moves to first interactive element

---

## Mobile Considerations

### Sidebar
- Width: 280px
- Overlay: Semi-transparent black (30% opacity)
- Animation: Slide in from left (200ms)
- Close: Click overlay, click X, or press Escape

### Tabs on Mobile
- Horizontal scroll for overflow tabs
- Minimum tab width: 80px
- Active tab: Sticky underline
- Tab text: Truncate with ellipsis

### Breakpoints
- Sidebar: Always visible at `lg:` (1024px)
- Tabs: Wrap to multiple rows if needed on `md:` (768px)
- Mobile: Sidebar collapses to hamburger menu

---

## Iconography

### Main Navigation Icons

| Page | Icon | Library |
|------|------|----------|
| Dashboard | LayoutDashboard | lucide-react |
| Customers | Users | lucide-react |
| Billing | DollarSign | lucide-react |
| Settings | Settings | lucide-react |

### Future Pages Icons

| Page | Icon |
|------|------|
| Publishing | Send |
| Analytics | BarChart3 |
| Support | LifeBuoy |
| Audit Logs | ScrollText |
| AI Usage | Cpu |
| System Health | HeartPulse |
| Content | FileText |
| Reports | FileText |
| Notifications | Bell |
| Automation | Zap |

---

## Implementation Checklist

- [ ] Update `OwnerSidebar.tsx` with new 2-section structure
- [ ] Style Control Center and Future Pages sections differently
- [ ] Make Future Pages section collapsed by default
- [ ] Implement tab navigation for Billing page
- [ ] Implement section navigation for Settings page
- [ ] Add URL redirects for old paths
- [ ] Add ARIA attributes for accessibility
- [ ] Test keyboard navigation
- [ ] Test mobile responsiveness
- [ ] Update active state styling
