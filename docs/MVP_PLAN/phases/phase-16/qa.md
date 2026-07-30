# Phase 16 — QA Checklist

---

## Invite Flow

- [ ] "Invite member" button works
- [ ] Email field + role selector in invite modal
- [ ] Invite email is sent (check logs)
- [ ] Invite link navigates to accept page
- [ ] Accepting invite adds user to workspace
- [ ] Invite shows "pending" until accepted
- [ ] Expired/used invite shows appropriate message

## Member Management

- [ ] Member list shows all members
- [ ] Each member shows name, email, role, status
- [ ] Owner can change roles via dropdown
- [ ] Owner can remove members
- [ ] Owner cannot remove themselves
- [ ] Non-owner cannot access member management

## Role Enforcement — Owner

- [ ] Can create/edit/delete content
- [ ] Can use AI
- [ ] Can manage members
- [ ] Can access settings
- [ ] Can connect social accounts
- [ ] Can publish content

## Role Enforcement — Editor

- [ ] Can create/edit content
- [ ] Can use AI
- [ ] Cannot manage members
- [ ] Cannot access billing/plans
- [ ] Cannot connect social accounts
- [ ] Cannot delete workspace

## Role Enforcement — Viewer

- [ ] Can view content (read-only)
- [ ] Can view calendar (read-only)
- [ ] Cannot create/edit/delete content
- [ ] Cannot use AI
- [ ] Cannot access settings
- [ ] Visual badge: "Viewing as client"
- [ ] All edit buttons hidden

## RLS Verification

- [ ] Viewer cannot INSERT content (API returns error)
- [ ] Editor cannot DELETE workspace (API returns error)
- [ ] Non-member cannot access workspace data (empty/null)
- [ ] Cross-workspace access returns empty for all roles

## Edge Cases

- [ ] User invited to two workspaces — both appear
- [ ] User removed from workspace — loses access immediately
- [ ] Last owner leaves — cannot remove self, transfer ownership option
- [ ] User deletes account — workspace still exists (owned by removed user edge case)
- [ ] Viewer with share link — can still view public calendar

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
