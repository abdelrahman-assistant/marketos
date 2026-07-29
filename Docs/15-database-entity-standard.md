# Database Entity Standard

Version: 1.0

Status: Required

This document defines the mandatory database standards for every entity created in MarketOS.

Every table must follow these rules unless there is a documented exception.

---

# Philosophy

The database is the foundation of MarketOS.

A bad schema creates technical debt.

A good schema enables years of development.

Every entity should be:

- Consistent
- Predictable
- Secure
- Auditable
- Scalable

---

# Primary Key

Every entity must use UUID.

Example

id UUID PRIMARY KEY DEFAULT gen_random_uuid()

Never use auto increment integers.

---

# Required Columns

Every business entity must contain:

id

created_at

updated_at

created_by

updated_by

deleted_at

deleted_by

---

# Audit Fields

## created_at

Timestamp when the record was created.

Immutable.

---

## updated_at

Updated automatically whenever the record changes.

---

## created_by

User who created the record.

Foreign Key → auth.users.id

---

## updated_by

Last user who modified the record.

Foreign Key → auth.users.id

---

## deleted_at

Used for Soft Delete.

NULL means active.

---

## deleted_by

Stores who deleted the record.

Allows complete audit history.

---

# Soft Delete

MarketOS never permanently deletes business data.

Delete means:

deleted_at IS NOT NULL

Restore means:

deleted_at = NULL

Permanent deletion is reserved for maintenance scripts only.

---

# Naming Convention

Tables

Plural

Examples

users

workspaces

plans

subscriptions

payments

posts

media

brands

---

Columns

snake_case

Examples

created_at

updated_by

workspace_id

subscription_id

plan_id

---

Foreign Keys

Always end with _id

Examples

workspace_id

owner_id

plan_id

subscription_id

---

# Foreign Keys

Every relationship must use explicit Foreign Keys.

Never rely on application logic.

Example

workspace_id

↓

workspaces.id

---

# Indexes

Index every column frequently used for:

Searching

Filtering

Sorting

Relationships

Examples

email

workspace_id

created_at

deleted_at

status

plan_id

---

# Unique Constraints

Use database constraints.

Never rely only on frontend validation.

Examples

email

slug

workspace + name

---

# Check Constraints

Use CHECK whenever possible.

Examples

price >= 0

storage_limit >= 0

trial_days >= 0

---

# JSON Usage

JSON should be the exception.

Use JSON only for:

Settings

Metadata

Provider Configuration

Flexible Options

Business data should always use proper columns.

---

# Enum Usage

Use enums only when values are stable.

Examples

payment_status

subscription_status

provider_type

Avoid enums for frequently changing business rules.

---

# Relationships

Prefer normalized relationships.

Avoid duplicated data.

Example

Workspace

↓

Subscription

↓

Plan

Instead of copying plan information into every workspace.

---

# Derived Data

Never store derived values.

Examples

Last Activity

Content Count

Member Count

Revenue Totals

These should be calculated or materialized when necessary.

Do not duplicate state.

---

# Business Rules

Business rules belong in:

Server Actions

Database Constraints

Policies

Not the frontend.

---

# Security

Every entity must respect:

Authentication

Authorization

Workspace Isolation

Platform Roles

Never expose cross-workspace data accidentally.

---

# Row Level Security

Every table should have RLS enabled.

Policies should be explicit.

Default behavior:

Deny.

Grant only required access.

---

# Transactions

Multiple related operations should execute inside transactions.

Never leave partial updates.

---

# Migrations

Every schema change requires a migration.

Never edit production schema manually.

Migration files should be:

Small

Focused

Reversible

---

# Seed Data

Development seed data should be isolated.

Production must never depend on seed scripts.

---

# Performance

Avoid unnecessary joins.

Avoid SELECT *

Always request only required fields.

Prefer pagination.

---

# Storage Strategy

Database stores:

Business Data

Relationships

Metadata

Cloudinary (or future storage providers) stores:

Images

Videos

Documents

Large Files

Only metadata belongs in PostgreSQL.

---

# Provider References

Store references.

Not provider implementation.

Example

media

↓

provider = cloudinary

provider_file_id

url

metadata

Allows changing providers later.

---

# Configuration

Business configuration belongs to:

system_settings

Never hardcode:

Limits

Prices

API URLs

Provider Keys

Feature Toggles

---

# Audit Logging

Important operations should be auditable.

Examples

Create

Update

Delete

Restore

Suspend

Role Change

Plan Change

Payment Change

The schema should support future Audit Logs without redesign.

---

# Definition of a Good Entity

A good entity:

✓ Has UUID

✓ Uses timestamps

✓ Supports soft delete

✓ Supports auditing

✓ Has explicit relationships

✓ Uses constraints

✓ Has indexes

✓ Uses RLS

✓ Avoids duplicated data

✓ Follows naming conventions

✓ Is migration-friendly

---

# Golden Rules

1. UUID everywhere.
2. Soft Delete by default.
3. Never hard delete business data.
4. Every entity is auditable.
5. Every relationship uses Foreign Keys.
6. Never duplicate derived data.
7. JSON is the exception.
8. Database constraints before frontend validation.
9. RLS on every business table.
10. Schema first, code second.