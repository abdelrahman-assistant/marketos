# Admin Dashboard — Task Breakdown

---

## Task A.1: Owner Layout & Sidebar

- Create `OwnerShell.tsx`:
  - `'use server'` component
  - Gets user via Supabase cookies
  - Checks `user.email === 'owner@marketos.com'`, redirects to `/` if not
  - Renders full-page flex layout: sidebar + main content area
  - Content area: `max-w-7xl`, responsive padding, scrollable

- Create `OwnerSidebar.tsx`:
  - `'use client'` component
  - 13 nav items with `lucide-react` icons (LayoutDashboard, BarChart3, Users, Building2, CreditCard, Receipt, DollarSign, Headphones, Cpu, HeartPulse, ScrollText, Flag, Settings)
  - Active link detection via `pathname`
  - Mobile: hamburger menu + overlay + slide-in (same pattern as Sidebar.tsx)
  - Bottom section: theme toggle, sign out

- Create `src/app/owner/layout.tsx`:
  - Imports `OwnerShell`, wraps children

## Task A.2: Overview Page

- `/owner` route
- 6 stat cards in a responsive grid (2 cols mobile → 4 cols tablet → 6 cols desktop):
  - Total Users
  - Active Workspaces
  - Active Subscriptions
  - Monthly Revenue (EGP)
  - AI Generations Today
  - Total Content Published
- Each card: icon, label, value (placeholder numbers)
- Skeleton loading state
- Empty state: "No data available yet"

## Task A.3: Analytics Page

- 3 stat cards: Total Reach, Total Engagement, Active Platforms
- Placeholder chart area: "Analytics charts will appear here"
- Empty state

## Task A.4: Users Page

- Header with "Users" title and "Total: —" count
- Table with columns: Email, Display Name, Workspaces, Plan, Status, Joined
- 5 placeholder rows
- Empty state

## Task A.5: Workspaces Page

- Header with "Workspaces" title and count
- Table with columns: Name, Owner, Members, Plans, Status, Created
- 5 placeholder rows
- Empty state

## Task A.6: Plans Page

- 3 plan tier cards (Free, Starter, Pro) with placeholder features
- Each card shows: name, price, feature list, status badge
- Empty state for no plans

## Task A.7: Subscriptions Page

- Migrate content from old `/owner/billing`:
  - 3 stat cards: Active Subscribers, Monthly Revenue, Total Subscriptions
  - Table: User ID, Plan, Status, Amount, Started, Expires
- 5 placeholder rows
- Empty state

## Task A.8: Payments Page

- Header with "Payments" title
- Table: Transaction ID, User, Amount, Plan, Status, Date
- 5 placeholder rows
- Empty state

## Task A.9: Support Page

- Inbox-style layout
- Placeholder: "Support ticket system coming soon"
- Empty state with envelope icon

## Task A.10: AI Usage Page

- 3 stat cards: Total Generations, Average Per User, Daily Average
- Placeholder chart area: "Usage trends chart will appear here"
- Empty state

## Task A.11: System Health Page

- 4 status cards in a grid:
  - API Service — green "Operational"
  - Database — green "Operational"
  - Authentication — green "Operational"
  - Background Jobs — green "Operational"
- "Last checked: just now" timestamp
- Refresh button (placeholder)

## Task A.12: Audit Logs Page

- Header with "Audit Logs" title
- Table: Timestamp, User, Action, Resource, Details
- 5 placeholder rows
- Empty state

## Task A.13: Feature Flags Page

- List of toggle cards:
  - AI Features — ON
  - Publishing — ON
  - Calendar Sharing — ON
  - Team Features — ON
  - Media Library — ON
  - Analytics — ON
- Each card: name, description, toggle switch (placeholder, non-functional)
- Empty state

## Task A.14: Settings Page

- Section for Platform Owner profile:
  - Email (read-only): `owner@marketos.com`
  - Display Name input (placeholder)
  - Notification preferences (placeholder toggles)
- Empty state

## Task A.15: Build & Verify

- Run `npm run build`
- Fix any TypeScript/ESLint errors
- Verify all 13 pages render
- Verify non-owner users are redirected
