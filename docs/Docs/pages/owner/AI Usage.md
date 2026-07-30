# AI Usage

> Version: MVP v1.0
> Role: Platform Owner
> Priority: Medium

---

# Purpose

The AI Usage page gives the platform owner complete visibility into AI consumption across MarketOS.

The goal is to monitor usage, estimate costs, detect abuse, and understand how AI features are being used.

This page is operational only and is not visible to customers.

---

# Problem

AI requests directly affect platform costs.

Without monitoring:

- Costs become unpredictable.
- Abuse is difficult to detect.
- Free users may consume excessive resources.
- It's impossible to estimate future infrastructure needs.

---

# User Goals

The owner should be able to:

- Monitor total AI requests.
- Estimate AI costs.
- Identify heavy users.
- View AI feature usage.
- Detect abnormal activity.

---

# Layout

The page contains five sections.

1. Header
2. AI Overview
3. Usage Charts
4. Top AI Users
5. Recent Requests

---

# Header

Title

AI Usage

Subtitle

Monitor AI activity across the platform.

---

# AI Overview

Cards

## Total Requests Today

Example

2,184 Requests

---

## Estimated Cost

Example

$4.18

---

## Active AI Users

Example

83 Users

---

## Average Requests / User

Example

26 Requests

---

# Usage Charts

## Daily Requests

Line chart

Last 30 days

---

## AI Feature Distribution

Pie Chart

Examples

Caption Generator

Strategy Generator

Chat Assistant

Hashtags

Content Ideas

Monthly Planner

---

# Top Users

Columns

User

Plan

Requests

Estimated Cost

Last Activity

---

Example

Ahmed Hassan

Starter

432

$0.78

Today

---

# Recent Requests

Columns

Time

User

Feature

Status

Tokens (Optional)

---

Example

10:42 AM

Ahmed

Caption Generator

Success

---

# Available Actions

MVP

✅ View User

✅ View Request Details

Future

❌ Block AI Access

❌ Limit User

❌ Retry Failed Request

❌ Export Logs

---

# Search

Search by

- User
- Email

---

# Filters

Date

Feature

Plan

Status

---

# Components

- KPI Cards
- Line Chart
- Pie Chart
- Data Table
- Search Bar
- Filter Bar

---

# Empty State

No AI activity yet.

Display

AI usage will appear here once users start using AI features.

---

# Loading State

Skeleton cards.

Skeleton charts.

Skeleton tables.

---

# Error State

Unable to load AI usage.

Retry button.

---

# Permissions

Platform Owner only.

---

# Navigation

Dashboard

↓

AI Usage

↓

User Details

---

# Data Sources

Supabase

- ai_logs
- profiles
- subscriptions

AI Provider

- Request Count
- Estimated Cost

---

# Success Criteria

The owner can:

- Monitor AI costs.
- Identify heavy users.
- Understand which AI features are most popular.
- Detect unusual usage patterns.

---

# Future Improvements

Not included in MVP.

- Token Analytics
- Cost Prediction
- Rate Limiting Dashboard
- AI Model Comparison
- Prompt Analytics
- Failed Request Analysis

---

# MVP Scope

Included

✅ AI Overview

✅ Usage Charts

✅ Top Users

✅ Recent Requests

Excluded

❌ Prompt Viewer

❌ Token Breakdown

❌ Rate Limit Controls

❌ AI Billing Reports