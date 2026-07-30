# Settings

> Version: MVP v1.0
> Role: Platform Owner
> Priority: High

---

# Purpose

The Settings page allows the platform owner to configure and maintain the MarketOS platform.

It centralizes platform-wide configuration, integrations, branding, and operational settings.

This page is accessible only by the platform owner.

---

# Problem

Without a centralized settings page, platform configuration becomes scattered across multiple pages and difficult to maintain.

The owner needs one place to configure the platform without editing code.

---

# User Goals

The owner should be able to:

- Update platform information.
- Configure integrations.
- Manage subscription plans.
- Configure AI settings.
- View system information.
- Control platform branding.

---

# Layout

The page contains seven sections.

1. General
2. Branding
3. AI
4. Integrations
5. Subscription Plans
6. Security
7. About

---

# General

Contains

Platform Name

Platform Description

Support Email

Timezone

Language

Date Format

Currency

Example

MarketOS

English

Africa/Cairo

EGP

---

# Branding

Allows the owner to customize the platform appearance.

Fields

Platform Logo

Favicon

Primary Color

Secondary Color

Default Light Theme

Default Dark Theme

---

# AI

Configure AI providers.

Fields

Provider

API Status

Default Model

Monthly Budget (Optional)

Example

Narouter

Connected

GPT-5

---

# Integrations

Display integration status.

Cards

Supabase

Cloudinary

Meta API

Google OAuth

GitHub OAuth

Each card shows

Connected

Disconnected

Last Sync

---

# Subscription Plans

Manage platform plans.

Plans

Free

Starter

Pro

For each plan

Name

Monthly Price

Workspace Limit

Storage Limit

AI Requests

Post Limit

---

# Security

Basic platform security.

Settings

Maintenance Mode

Allow New Registrations

Require Email Verification

Enable Debug Mode

---

# About

Displays

Platform Version

Build Number

Deployment Date

Database Version

Environment

---

# Available Actions

MVP

✅ Save Settings

✅ Upload Logo

✅ Update Plan Limits

Future

❌ Backup Database

❌ Restore Database

❌ SMTP Settings

❌ CDN Configuration

❌ Queue Management

---

# Components

- Tabs
- Input Fields
- Toggle Switches
- Upload Component
- Color Picker
- Save Button
- Status Cards

---

# Loading State

Display skeleton loaders.

---

# Error State

Unable to save settings.

Retry Button.

---

# Success State

Settings updated successfully.

---

# Permissions

Platform Owner only.

---

# Navigation

Dashboard

↓

Settings

↓

Section

---

# Data Sources

Supabase

settings

plans

branding

Cloudinary

logos

Meta API

connection status

---

# Success Criteria

The owner can configure the platform without touching the codebase.

All changes are applied immediately where possible.

---

# Future Improvements

Not included in MVP.

- SMTP Configuration
- Queue Dashboard
- Webhook Management
- Feature Flags
- Audit Logs
- Backup & Restore
- System Health
- API Keys Management

---

# MVP Scope

Included

✅ General Settings

✅ Branding

✅ AI Configuration

✅ Integrations Status

✅ Subscription Plans

✅ Security Toggles

Excluded

❌ Database Tools

❌ Queue Monitoring

❌ Server Configuration

❌ Audit Logs

❌ Feature Flags
