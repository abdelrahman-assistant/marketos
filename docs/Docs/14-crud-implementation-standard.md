# CRUD Implementation Standard

Version: 1.0

Status: Required

This document defines the mandatory engineering standard for implementing any CRUD feature in MarketOS.

Every manageable entity must follow these rules.

No exceptions.

---

# Core Principle

A CRUD feature is not considered complete simply because Create, Read, Update, and Delete work.

A CRUD feature is complete only when it is:

- Functional
- Secure
- Validated
- Responsive
- Tested
- Production Ready

---

# Engineering Workflow

Every CRUD implementation must follow this order.

## Phase 1 — Analysis

Before writing any code:

- Understand the entity.
- Read related documentation.
- Identify business rules.
- Identify permissions.
- Identify dependencies.
- Identify relationships.
- Decide whether CRUD is actually required.

Never implement CRUD without analysis.

---

## Phase 2 — Planning

Before implementation explain:

- Database changes
- API changes
- Server Actions
- Validation rules
- Permission model
- UI structure
- Components
- Risks

Implementation starts only after the plan is approved.

---

# Standard CRUD Operations

Every CRUD module should support:

- List
- View Details
- Create
- Update
- Delete

When appropriate also support:

- Restore
- Archive
- Suspend
- Activate

Hard Delete is forbidden unless explicitly documented.

---

# Table Requirements

Every management table should include:

- Search
- Filters
- Sorting
- Pagination
- Actions Menu

Optional:

- Bulk Actions
- Bulk Archive
- Bulk Restore

---

# Forms

Every form must include:

- Validation
- Required field indicators
- Error messages
- Loading state
- Success state
- Cancel action

Never submit invalid data.

---

# Validation

Validation exists in two places:

Frontend

↓

Backend

Frontend validation improves UX.

Backend validation guarantees integrity.

Never rely on frontend validation alone.

---

# Permissions

Every CRUD action must verify permissions.

Never trust client-side permissions.

Permission checks belong to the server.

---

# Soft Delete

Default behavior:

Soft Delete

Not Hard Delete.

Deleted data must be recoverable.

If permanent deletion is required, it must be a separate protected action.

---

# Search

Search should support:

- Name
- ID
- Email
- Keywords

Depending on the entity.

Search should be server-side.

---

# Filtering

Filters depend on the entity.

Examples:

Status

Plan

Date

Owner

Workspace

Role

Type

---

# Sorting

Common sorting options:

Newest

Oldest

Alphabetical

Recently Updated

Most Active

---

# Pagination

Large datasets must use server-side pagination.

Never load thousands of records into the browser.

---

# Empty States

Every CRUD page must support:

- No Data
- No Search Results
- No Filter Results

Each state should guide the user.

---

# Loading States

Every async action requires:

Skeletons

Loading Buttons

Disabled Inputs

Loading Tables

Never leave users wondering.

---

# Error Handling

Handle:

Validation Errors

Permission Errors

Network Errors

Unexpected Errors

Errors must be understandable.

---

# Success Feedback

Every successful action should display feedback.

Examples:

Workspace created.

Plan updated.

User suspended.

Settings saved.

---

# Audit Logging

Important actions should be logged.

Examples:

Delete

Restore

Suspend

Role Change

Plan Change

Payment Change

Future Audit Log integration should require no UI changes.

---

# Reusable Components

Reuse existing components whenever possible.

Examples:

Drawer

Dialog

Confirm Dialog

Table

Badge

Status Chip

Search Bar

Pagination

Never duplicate UI.

---

# UI Rules

Every CRUD page must follow the Design System.

No custom styles.

No inconsistent spacing.

No random colors.

Use shared components.

---

# Responsive Design

Every CRUD page must support:

Desktop

Tablet

Mobile

No horizontal scrolling unless absolutely necessary.

---

# Accessibility

Support:

Keyboard Navigation

Focus States

ARIA Labels

Screen Readers

Accessible Forms

---

# Security

Never expose data users should not see.

Always verify:

Authentication

Authorization

Ownership

Workspace Isolation

Platform Role

---

# Performance

Prefer:

Server Components

Server Actions

Lazy Loading

Pagination

Optimized Queries

Avoid unnecessary requests.

---

# Data Source

Production pages must use real platform data.

Never use hardcoded datasets.

Allowed:

Loading

Empty

Error

Forbidden:

Fake production data.

---

# Self Review

Before completing a CRUD feature verify:

✓ Create works

✓ Read works

✓ Update works

✓ Delete works

✓ Restore works (if supported)

✓ Validation works

✓ Search works

✓ Filters work

✓ Sorting works

✓ Pagination works

✓ Permissions work

✓ Loading works

✓ Errors handled

✓ Empty states exist

✓ Responsive

✓ Accessible

✓ No duplicated code

✓ Compiles successfully

---

# Definition of Done

A CRUD feature is complete only when:

- Code compiles.
- Business rules are respected.
- Permissions are enforced.
- UX is polished.
- Responsive.
- Accessible.
- Uses shared components.
- Follows project architecture.
- Follows Design System.
- Uses real data.
- Passes self-review.

Only then may the task be marked complete.

---

# Golden Rules

1. Analyze before coding.
2. Plan before implementation.
3. Secure every action.
4. Validate everything.
5. Never hard delete by default.
6. Reuse components.
7. Follow the Design System.
8. No hardcoded production data.
9. Test before completion.
10. Production quality is the minimum standard.