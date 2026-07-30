# Phase 01 — Task Breakdown

---

## Task 1.1: Set up Supabase Project

- Create Supabase project
- Enable email/password auth
- Configure site URL and redirect URLs
- Run the SQL migration from README.md (tables, RLS, triggers)

## Task 1.2: Set up Next.js Project

- Initialize Next.js with TypeScript (app router)
- Install dependencies: @supabase/supabase-js, @supabase/ssr, lucide-react, next-themes, tailwindcss
- Configure Tailwind with design system tokens (colors, spacing, radius, fonts)
- Set up Supabase client helpers (server, browser, middleware)

## Task 1.3: Auth Pages

- Create `/login` page (email + password + "Forgot password?" link)
- Create `/register` page (email + password + name)
- Create `/reset-password` page (email input → confirmation)
- Create `/update-password` page (new password form)
- Auth middleware: redirect unauthenticated users to /login

## Task 1.4: Workspace Creation

- Create `/workspace/create` page (name input + submit)
- On submit: create workspace in Supabase, redirect to Content page
- If user has a workspace already, skip creation and go to Content page

## Task 1.5: Navigation Shell

- Create `app/layout.tsx` with sidebar + main content area
- Sidebar items: Content, Calendar, Strategy, Settings (placeholder pages)
- Active state: highlight current page
- Workspace name displayed at top of sidebar
- Theme toggle (light/dark) in sidebar footer or header

## Task 1.6: Design System Components

- `Card`: rounded, shadow, padding, warm background
- `Button`: primary (teal filled), secondary (surface + border), ghost (transparent), danger (red)
- `Input`: 48px height, 14px radius, focus ring, label, error state
- `Skeleton`: placeholder for loading states
- `EmptyState`: icon + title + description + action button
- `ErrorBoundary`: catches React errors, shows fallback UI
- `Toast`: fixed bottom-right, success/error/info variants, auto-dismiss

## Task 1.7: Theme System

- Integrate next-themes
- Define light theme CSS variables
- Define dark theme CSS variables
- Theme toggle button in sidebar
- Persist theme preference

## Task 1.8: Placeholder Pages

- Content page: title + EmptyState "Your content will appear here"
- Calendar page: title + EmptyState "Your calendar will appear here"
- Strategy page: title + EmptyState "Complete your strategy"
- Settings page: title + placeholder for future settings
- Dashboard: redirect to Content (or show simple welcome message)

## Task 1.9: Autosave Foundation

- Create `useAutosave` hook (debounce 2s, call save function)
- Create `useRealtime` hook (subscribe to Supabase changes — basic version)

## Task 1.10: Self Review + QA

- Run QA checklist (qa.md)
- Fix any issues found
- Verify zero console/TS/ESLint errors
- Verify mobile responsiveness
- Verify keyboard navigation (Tab, Enter, Escape)
