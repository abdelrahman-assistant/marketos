# Users

> Version: MVP v1.0
> Role: Platform Owner
> Priority: Critical

---

# Purpose

The Users page allows the platform owner to manage every registered account on MarketOS.

It provides a centralized place to monitor users, view their subscriptions, manage account status, and offer support when needed.

This page is designed for platform administration only and is never visible to clients.

---

# Problem

As the platform grows, the owner needs a fast way to:

- Find any user.
- View subscription status.
- Check account activity.
- Help users with account issues.
- Monitor platform growth.

Without this page, managing users becomes difficult and time-consuming.

---

# User Goals

The owner should be able to:

- View all registered users.
- Search users instantly.
- Filter users.
- Open a user profile.
- View subscription details.
- Enable or disable an account.
- Monitor account activity.

---

# Layout

The page consists of four sections.

1. Header
2. Statistics
3. Filters
4. Users Table

---

# Header

Contains:

Title

Users

Subtitle

Manage all platform users.

Right Side

- Search
- Export (Future)

---

# Statistics

Display quick platform numbers.

Cards:

## Total Users

Example

1,248 Users

---

## Active Users

Users who logged in during the last 30 days.

---

## Premium Users

Users with an active paid subscription.

---

## New This Month

Users registered during the current month.

---

# Filters

Available filters:

Search

Search by:

- Name
- Email

Status

- Active
- Suspended

Plan

- Free
- Starter
- Pro

Sort

- Newest
- Oldest
- Most Active

---

# Users Table

Columns

Avatar

Name

Email

Plan

Workspaces

Joined Date

Last Login

Status

Actions

---

Example Row

👤 Ahmed Hassan

ahmed@email.com

Starter

3 Workspaces

July 10, 2026

Today

Active

View

---

# User Profile Drawer

Clicking a user opens a side drawer.

Contains

Basic Information

- Avatar
- Name
- Email
- Country
- Join Date

Subscription

- Current Plan
- Renewal Date
- Payment Status

Workspace Summary

- Total Workspaces
- Active Workspace
- Total Posts

Activity

- Last Login
- AI Requests
- Storage Usage

---

# Available Actions

For MVP

✅ View Profile

✅ Suspend Account

✅ Reactivate Account

Future

❌ Delete User

❌ Reset Password

❌ Login As User

❌ Send Email

---

# Search

Instant search.

Supports

- Name
- Email

Results update immediately.

---

# Components

- Page Header
- KPI Cards
- Search Bar
- Filter Dropdown
- Data Table
- Status Badge
- User Drawer
- Pagination

---

# Empty State

No users found.

Display

No registered users yet.

---

# Loading State

Skeleton cards.

Skeleton table.

---

# Error State

Unable to load users.

Retry Button.

---

# Permissions

Owner only.

---

# Navigation

Dashboard

↓

Users

↓

Click User

↓

User Drawer

---

# Data Sources

Supabase

profiles

subscriptions

workspaces

activity_logs

---

# Success Criteria

The owner can:

- Find any user in under 10 seconds.
- Open a profile in one click.
- Suspend or reactivate accounts instantly.
- View subscription information without leaving the page.

---

# Future Improvements

Not included in MVP.

- User impersonation
- Email history
- Login history map
- Device list
- Security events
- Payment history
- Support tickets
- User notes
- Export CSV

---

# MVP Scope

Included

✅ User List

✅ Search

✅ Filters

✅ Statistics

✅ User Drawer

✅ Suspend / Reactivate

Excluded

❌ Delete Users

❌ Export

❌ Login As User

❌ Security Center

❌ Support Tickets