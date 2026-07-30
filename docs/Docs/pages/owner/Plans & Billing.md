# Plans & Billing

> Version: MVP v1.0
> Role: Platform Owner
> Priority: High

---

# Purpose

The Plans & Billing page allows the platform owner to manage subscription plans and monitor customer payments.

For the MVP, this page focuses on subscription management rather than accounting.

The goal is to answer one question quickly:

Who is paying, who isn't, and what plan is each customer using?

---

# Problem

As the platform grows, manually tracking subscriptions becomes impossible.

The owner needs one place to:

- View all subscriptions.
- Know who is on the Free plan.
- See recent payments.
- Detect expired subscriptions.
- Upgrade or downgrade customer plans if needed.

---

# User Goals

The owner should be able to:

- View all subscription plans.
- Monitor active subscriptions.
- View payment history.
- Identify expired subscriptions.
- Change a customer's plan.
- View Monthly Recurring Revenue (MRR).

---

# Layout

The page consists of five sections.

1. Header
2. Revenue Overview
3. Plans
4. Subscription Table
5. Recent Payments

---

# Header

Title

Plans & Billing

Subtitle

Manage subscriptions and monitor platform revenue.

---

# Revenue Overview

Cards

## Monthly Revenue

Example

3,600 EGP

---

## Active Subscribers

Example

18

---

## Free Users

Example

124

---

## Expiring Soon

Subscriptions ending within 7 days.

---

# Plans

Display available plans.

## Free

Price

0 EGP

Limits

- 1 Workspace
- 100 Posts
- 500 MB Storage

---

## Starter

Price

300 EGP / Month

---

## Pro

Price

600 EGP / Month

---

Clicking a plan opens its details.

---

# Subscription Table

Columns

Customer

Email

Current Plan

Status

Started

Expires

Last Payment

Actions

---

Example

Ahmed Hassan

Starter

Active

01 Jul 2026

01 Aug 2026

300 EGP

Manage

---

# Subscription Drawer

Contains

Customer Information

Current Plan

Workspace Count

Storage Used

AI Usage

Payment Status

Renewal Date

Payment History

---

# Recent Payments

Simple table

Customer

Amount

Method

Date

Status

---

Example

Ahmed Hassan

300 EGP

Instapay

Today

Paid

---

# Available Actions

MVP

✅ Upgrade Plan

✅ Downgrade Plan

✅ Cancel Subscription

✅ Mark Payment Received

Future

❌ Refund Payment

❌ Generate Invoice

❌ Discount Coupons

❌ Automatic Renewal Settings

---

# Search

Search by

- Name
- Email

---

# Filters

Plan

Status

Payment Status

Renewal Date

---

# Components

- Revenue Cards
- Plan Cards
- Subscription Table
- Payment Table
- Status Badge
- Customer Drawer

---

# Empty State

No subscriptions yet.

Display

No customers have subscribed to a paid plan.

---

# Loading State

Skeleton cards.

Skeleton tables.

---

# Error State

Unable to load billing information.

Retry Button.

---

# Permissions

Platform Owner only.

---

# Navigation

Dashboard

↓

Plans & Billing

↓

Customer Subscription

---

# Data Sources

Supabase

- profiles
- subscriptions
- payments

---

# Success Criteria

The owner can:

- Know current monthly revenue in seconds.
- View every active subscription.
- Find expired subscriptions quickly.
- Change a customer's plan in one click.

---

# Future Improvements

Not included in MVP.

- Stripe Dashboard
- Paymob Dashboard
- Fawry Integration
- Automatic Invoices
- Coupon System
- Taxes
- Revenue Forecasting
- Refund Management

---

# MVP Scope

Included

✅ Revenue Cards

✅ Subscription List

✅ Plan Management

✅ Payment History

Excluded

❌ Coupons

❌ Refunds

❌ Tax Reports

❌ Advanced Accounting

❌ Financial Analytics