# Publishing Center

Version: MVP v2.0

Role: Client

Priority: ⭐⭐⭐⭐ High

---

# Overview

The Publishing Center connects MarketOS with social media platforms.

It is responsible for publishing scheduled content, managing connected accounts, monitoring publishing status, and handling failures.

Publishing is a feature of MarketOS.

It is not the product itself.

---

# Product Philosophy

Content is created in the Content Workspace.

Publishing simply delivers that content to social platforms.

The Publishing Center should never become another content editor.

Its only responsibility is publishing operations.

---

# User Goal

"I want MarketOS to publish my approved content automatically without leaving the platform."

---

# Entry Point

Publishing becomes available after at least one social account is connected.

Without connected accounts,

the user can still use every other feature inside MarketOS.

---

# Experience

The Publishing Center works like a control room.

Users can immediately understand

• Which accounts are connected

• What will be published today

• Failed publications

• Publishing history

• Platform health

Everything is visible from one page.

---

# Main Sections

## Connected Accounts

Displays every connected platform.

Each card shows

Platform

Account Name

Profile Picture

Connection Status

Last Sync

Reconnect Button

Disconnect Button

Supported Platforms

Facebook

Instagram

LinkedIn

TikTok

X

Threads

---

## Publishing Queue

Shows all scheduled posts waiting for publishing.

Each item displays

Title

Workspace

Platform

Scheduled Time

Status

Retry

Cancel

Preview

---

## Publishing History

Displays previously published content.

Information

Published At

Platform

Result

Post Link

Error (if any)

---

## Failed Publications

Shows only failed posts.

Actions

Retry

Edit

Open Content

View Error

---

## Publishing Status

Possible states

Queued

Publishing

Published

Failed

Canceled

---

# User Flow

Connect Account

↓

Verify Connection

↓

Schedule Content

↓

Publishing Queue

↓

Publish

↓

Success

or

↓

Retry

---

# Business Rules

One workspace can connect multiple accounts.

The same platform may have multiple pages/accounts.

Only Ready content can enter the publishing queue.

Failed publishing never deletes content.

Retry keeps original schedule unless changed manually.

Disconnecting an account never removes content.

---

# Components

Connected Account Cards

Publishing Queue

History Table

Status Badges

Platform Cards

Retry Dialog

Health Indicator

---

# Empty State

No connected accounts.

Connect your first social account.

Primary Button

Connect Account

---

# Loading

Skeleton Cards

Skeleton Queue

---

# Error

Unable to connect account.

Retry Connection.

---

# Permissions

Workspace Owner

Editor

Manager

Viewer (Read Only)

---

# AI Integration

AI may recommend

Best publish time

Platform selection

Posting frequency

Publishing conflicts

Optimal publishing windows

---

# Success Metrics

Publishing succeeds automatically.

Users trust MarketOS as the final publishing destination.

Publishing failures are easy to understand and recover from.

---

# Future Vision

Bulk Publishing

Cross Platform Publishing

Approval Before Publish

Recurring Publishing

Publishing Rules

Timezone Automation

Platform Health Dashboard

Auto Retry Rules

---

# MVP Scope

Included

✅ Connect Meta Accounts

✅ Publishing Queue

✅ Publishing History

✅ Failed Posts

✅ Retry Publishing

✅ Status Tracking

Excluded

❌ Bulk Publish

❌ Recurring Posts

❌ Approval Gates

❌ Smart Retry Rules

❌ Timezone Automation
