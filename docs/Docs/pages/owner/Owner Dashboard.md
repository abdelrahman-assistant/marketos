# Owner Dashboard

> Version: MVP v1.0
> Role: Platform Owner
> Priority: Critical

---

# Purpose

The Owner Dashboard is the control center of MarketOS.

Its purpose is to give the platform owner a complete overview of the business in less than one minute.

The owner should immediately understand:

- Is the platform healthy?
- Are users active?
- Are subscriptions increasing?
- Is AI usage under control?
- Are there any issues that require attention?

This page is never used for client work.
It is only used to manage and monitor the entire platform.

---

# Problem

Without a centralized dashboard, the owner must manually check multiple pages to understand platform status.

The dashboard solves this by aggregating the most important metrics into one place.

---

# User Goals

The owner should be able to:

- Monitor platform growth
- Track active users
- Monitor subscription revenue
- Monitor AI costs
- Detect unusual activity
- Navigate quickly to important sections

---

# Layout

The page is divided into five sections.

1. Header
2. KPI Cards
3. Charts
4. Recent Activity
5. Quick Actions

---

# Header

Contains:

- Welcome message

Example:

Good Morning, Doda 👋

Platform is running normally.

Right side:

- Current date
- Notification icon
- Profile menu

---

# KPI Cards

First row contains six cards.

## Total Users

Shows

- Total registered users
- Percentage growth this month

Example

1,248 Users
+12%

---

## Active Workspaces

Shows

Number of active workspaces.

Example

328 Active Workspaces

---

## Monthly Revenue

Shows

Current month's revenue.

Example

18,450 EGP

For MVP:

Can simply display

Premium Users × Plan Price

---

## Active Subscriptions

Shows

Free Users

Starter

Pro

Cancelled

---

## AI Usage

Shows

Total AI requests today.

Example

2,340 Requests

Also displays

Estimated AI cost.

---

## Storage Usage

Shows

Cloudinary usage.

Example

14 GB / 25 GB

---

# Charts

## User Growth

Line chart.

Last 30 days.

---

## Revenue

Bar chart.

Monthly revenue.

---

## Plan Distribution

Donut chart.

Free

Starter

Pro

---

# Recent Activity

Table showing latest platform events.

Columns

Time

User

Action

Workspace

Example

Ahmed

Created Workspace

10 minutes ago

---

# Quick Actions

Small action cards.

Examples

Create Announcement

Manage Plans

Open Users

View Billing

System Settings

---

# Notifications

Show important alerts.

Examples

Cloudinary storage above 80%

Supabase errors

Large AI usage spike

New payment received

Subscription expired

---

# Search

Global search.

Can search

Users

Workspace

Email

Subscription

---

# Components

- Header
- KPI Card
- Line Chart
- Donut Chart
- Bar Chart
- Activity Table
- Notification Card
- Quick Action Card

---

# Empty State

If platform has no users.

Display

Welcome to MarketOS.

Create your first account to begin monitoring your platform.

---

# Loading State

Display skeleton cards.

Skeleton charts.

Skeleton activity table.

---

# Error State

Unable to load dashboard.

Retry button.

---

# Permissions

Owner only.

No other role can access this page.

---

# Navigation

Sidebar

↓

Dashboard

Users

Workspaces

Plans

AI Usage

Settings

---

# Data Sources

Supabase

Users

Profiles

Subscriptions

Workspaces

Cloudinary

Storage usage

AI Provider

Requests

Token usage

---

# Success Criteria

The owner can understand the platform status within 60 seconds.

The page loads in less than 2 seconds.

All KPI cards update automatically.

---

# Future Improvements

Not part of MVP.

- Live realtime updates
- Revenue forecasting
- User retention analysis
- AI cost prediction
- Server health monitoring
- Weekly email reports
- Custom dashboard widgets

---

# MVP Scope

Included

✅ KPI Cards

✅ Revenue

✅ User Growth

✅ Recent Activity

✅ Quick Actions

✅ Notifications

Excluded

❌ Advanced Analytics

❌ Custom Widgets

❌ Multi-admin Dashboard

❌ Audit Logs

❌ Server Monitoring
