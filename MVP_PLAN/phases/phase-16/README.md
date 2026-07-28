# Phase 16 — Team Features

---

## Goal

Users can invite team members to their workspace, assign roles, and collaborate on content — enabling agencies to manage client workspaces with their team.

## Dependencies

Phase 01 (Auth + Workspace), Phase 06 (Product Hardening — RLS must be solid before multi-user).

## What We Are Building

### 1. Invite Flow

- "Invite member" button in workspace settings
- Email input + role selector (Editor, Viewer)
- Sends invite email with accept link
- On accept: user added to workspace_members
- Invite status: pending / accepted / declined

### 2. Member List

- See all workspace members with their roles
- Remove member (owner only)
- Change role (owner only)
- Current user's role displayed

### 3. Role-Based Permissions

- Owner: full access (create/edit/delete everything, manage members)
- Editor: create/edit content, use AI, view calendar, view strategy
- Viewer: read-only access to all pages, no create/edit/delete

### 4. RLS Updates

- All existing policies updated to check `workspace_members` in addition to `owner_id`
- New policies for `workspace_members` table itself

### 5. Client Read-Only View

- Simplified view for clients (Viewer role)
- Calendar + content list in read-only mode
- No sidebar actions, no edit buttons, no settings access

## Data Model

```sql
CREATE TABLE public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'editor', 'viewer')),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  UNIQUE(workspace_id, user_id)
);

ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view workspace members"
  ON public.workspace_members FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Owners can manage workspace members"
  ON public.workspace_members FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid() AND role = 'owner'
    )
  );
```

### Updated RLS for Existing Tables

All existing tables (content, strategy, campaigns, media, etc.) need updated policies:
```sql
-- Helper function to check workspace access
CREATE OR REPLACE FUNCTION public.user_has_workspace_access(ws_id UUID, min_role TEXT DEFAULT 'viewer')
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND (
        (min_role = 'viewer') OR
        (min_role = 'editor' AND role IN ('editor', 'owner')) OR
        (min_role = 'owner' AND role = 'owner')
      )
  )
  OR EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = ws_id AND owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## Acceptance Criteria

- [ ] Invite email sent, accepted, user added to workspace
- [ ] Editor can create/edit content, Viewer can only read
- [ ] Owner can change roles and remove members
- [ ] RLS updated to check workspace_members instead of just owner_id
- [ ] All previous phases work with multi-user workspaces
- [ ] Client read-only view works correctly

## Estimated Time

10 days.
