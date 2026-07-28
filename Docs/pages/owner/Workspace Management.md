# Workspace Management

> Version: MVP v1.0
> Role: Platform Owner
> Priority: High

---

# Purpose

The Workspace Management page allows the platform owner to monitor every workspace created on MarketOS.

Its goal is to provide visibility into customer activity, workspace usage, and overall platform adoption while giving the owner the ability to assist users when necessary.

The owner does not manage client work.
This page exists for monitoring and support purposes only.

---

# Problem

As the number of customers grows, it becomes difficult to understand:

- How many workspaces exist.
- Which workspaces are active.
- Which customers are actually using the platform.
- Which workspaces consume the most storage.
- Which workspaces may require support.

This page centralizes all workspace information.

---

# User Goals

The owner should be able to:

- View every workspace.
- Search workspaces.
- Identify inactive workspaces.
- View workspace statistics.
- Open workspace details.
- Monitor storage usage.
- Monitor activity.

---

# Layout

The page consists of four sections.

1. Header
2. Statistics
3. Filters
4. Workspace Table

---

# Header

Title

Workspace Management

Subtitle

Monitor all customer workspaces.

Right Side

Search Bar

---

# Statistics

Display platform-wide workspace metrics.

Cards

## Total Workspaces

Example

486 Workspaces

---

## Active Workspaces

Workspaces with activity during the last 30 days.

---

## New This Month

Recently created workspaces.

---

## Average Posts

Average number of posts created per workspace.

---

# Filters

Search

Search by:

- Workspace Name
- Owner Name

Filter By

- Active
- Inactive

Plan

- Free
- Starter
- Pro

Sort

- Newest
- Most Active
- Largest Storage

---

# Workspace Table

Columns

Workspace

Owner

Plan

Posts

Media

Storage

Created

Last Activity

Status

Actions

---

Example

Acme Marketing

Ahmed Hassan

Starter

84

142

620 MB

July 2026

Today

Active

View

---

# Workspace Details Drawer

Selecting a workspace opens a side drawer.

---

## Basic Information

- Workspace Name
- Owner
- Created Date
- Subscription Plan

---

## Usage

Display

- Total Posts
- Scheduled Posts
- Draft Posts
- Media Files
- Storage Used
- AI Requests

---

## Team

For MVP

Display only:

Workspace Owner

Future

Team Members

---

## Recent Activity

Recent actions inside the workspace.

Examples

Created Post

Uploaded Media

Generated AI Caption

Created Campaign

---

# Available Actions

MVP

✅ View Workspace

✅ Open Owner Profile

Future

❌ Disable Workspace

❌ Archive Workspace

❌ Transfer Ownership

❌ Export Workspace

---

# Search

Supports

- Workspace Name
- Owner Name

Instant search results.

---

# Components

- Page Header
- KPI Cards
- Search Bar
- Filter Bar
- Workspace Table
- Status Badge
- Details Drawer
- Pagination

---

# Empty State

No workspaces found.

Display

No customer workspaces have been created yet.

---

# Loading State

Skeleton KPI cards.

Skeleton table.

Skeleton drawer.

---

# Error State

Unable to load workspaces.

Retry Button.

---

# Permissions

Platform Owner only.

---

# Navigation

Dashboard

↓

Workspace Management

↓

Workspace Details

---

# Data Sources

Supabase

- workspaces
- profiles
- subscriptions
- content
- media
- activity_logs

---

# Success Criteria

The owner can:

- Find any workspace in under 10 seconds.
- View workspace health instantly.
- Understand customer engagement.
- Provide support without accessing customer content directly.

---

# Future Improvements

Not included in MVP.

- Workspace impersonation
- Storage analytics
- AI usage charts
- Workspace export
- Activity heatmap
- Team management
- Archive workspace
- Restore workspace

---

# MVP Scope

Included

✅ Workspace List

✅ Search

✅ Statistics

✅ Details Drawer

✅ Activity Summary

Excluded

❌ Edit Workspace

❌ Delete Workspace

❌ Archive Workspace

❌ Transfer Ownership

❌ Workspace Analytics