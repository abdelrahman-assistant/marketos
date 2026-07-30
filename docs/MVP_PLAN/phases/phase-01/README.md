# Phase 01 — Auth & Workspace

---

## Goal

A user can create an account, log in, and create a workspace. They can see an empty shell with working navigation.

## Dependencies

None. This is the first phase.

## What We Are Building

### 1. Authentication

- Register page (email + password)
- Login page
- Password reset flow
- Auth redirect (logged-in users go to workspace, logged-out users go to login)

### 2. Workspace

- After registration, user is prompted to create a workspace
- Workspace requires only a name
- Workspace is created immediately

### 3. Navigation Shell

- Sidebar with workspace name and navigation items
- Active state on current page
- Links to: Content, Calendar, Strategy, Settings (all empty — will be built in later phases)

### 4. Design System

- Theme provider (light/dark)
- Color tokens from design system
- Typography (Inter font, defined scale)
- Spacing scale
- Base components (Card, Button, Input, Skeleton, EmptyState, ErrorBoundary)
- Toast system (success, error, info)

## Data Model

```sql
-- Run in Supabase SQL editor

CREATE TABLE public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own workspaces"
  ON public.workspaces FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY "Users can create workspaces"
  ON public.workspaces FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update own workspaces"
  ON public.workspaces FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "Users can delete own workspaces"
  ON public.workspaces FOR DELETE
  USING (owner_id = auth.uid());

-- Create a profile for each user
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

## Acceptance Criteria

- [ ] User can register with email + password
- [ ] User can log in with registered credentials
- [ ] User can reset password (email sent, link works)
- [ ] After login, user lands on workspace creation page (if no workspace exists)
- [ ] User can create a workspace with a name
- [ ] After workspace creation, user lands on Content page (empty state)
- [ ] Sidebar shows workspace name and navigation items
- [ ] Light/dark theme toggle works and persists
- [ ] Toast appears on successful actions
- [ ] Logged-out users cannot access workspace pages (redirect to login)
- [ ] Console has zero errors

## Estimated Time

3 days.
