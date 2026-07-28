# Phase 16 — Task Breakdown

---

## Task 16.1: Workspace Members Migration

- Run workspace_members SQL from README.md
- Create helper function `user_has_workspace_access`
- Backfill: add workspace owner as member with 'owner' role for all existing workspaces
- Create server actions:
  - `getWorkspaceMembers(workspaceId)`
  - `inviteMember(workspaceId, email, role)` — sends invite
  - `acceptInvite(inviteId)` — sets accepted_at
  - `removeMember(workspaceId, userId)`
  - `changeMemberRole(workspaceId, userId, newRole)`

## Task 16.2: Invite Email Flow

- Create invite email template (via Resend or SMTP)
- Invite link: `/accept-invite?token={invite_id}`
- Accept page: if logged in, accept immediately; if not, redirect to login then accept
- On accept: set accepted_at, redirect to workspace
- Handle expired/used invite links

## Task 16.3: Member Management UI

- Settings → Members section
- Member list: avatar, name, email, role badge, status (pending/accepted)
- "Invite member" button → modal with email + role selector
- Role dropdown per member (owner only)
- "Remove" button with confirmation (owner only, cannot remove self)

## Task 16.4: RLS Policy Updates

- Update all existing RLS policies across:
  - `workspaces` — owner OR member with appropriate role
  - `content` — owner OR member with editor/viewer role
  - `strategy` — owner OR member with editor/viewer role
  - `campaigns` — owner OR member with editor/viewer role
  - `media` — owner OR member with editor/viewer role
  - `connected_accounts` — owner only
  - `publish_logs` — owner OR member with editor/viewer role
- Verify each policy with test queries for each role

## Task 16.5: Frontend Role Enforcement

- Create `useWorkspaceRole()` hook or context
- Returns current user's role in current workspace
- Use to conditionally show/hide:
  - Create/edit/delete buttons (editors + owners)
  - Settings/members tabs (owner only)
  - Publishing actions (owner + editor)
  - Delete/archive actions (owner + editor)
- Sidebar: viewers see limited items (no settings, no publishing)

## Task 16.6: Client Read-Only View

- If user has 'viewer' role:
  - All create/edit/delete buttons hidden
  - AI toolbar hidden
  - Settings page shows "Read-only workspace" message
  - Calendar shows content but no edit actions
  - Content editor opens in preview mode (no edit fields)
- Clear visual indicator: "You are viewing this workspace as a client"

## Task 16.7: QA

- Run QA checklist
- Test all roles: owner, editor, viewer
- Test invite flow end-to-end
- Test all previous phases with multi-user workspaces
- Verify zero console/TS/ESLint errors
