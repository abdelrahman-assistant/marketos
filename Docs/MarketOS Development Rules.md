# MarketOS Development Rules

Version: 1.0

Status: Required

Purpose

This document defines the engineering rules for MarketOS.

The goal is to build a fast, maintainable MVP that can evolve into a scalable SaaS without unnecessary complexity.

Every feature should follow these principles.

---

# Core Philosophy

Build simple.

Ship fast.

Keep the code easy to understand.

Optimize only after users exist.

Never build architecture for imaginary scale.

---

# Rule 1

Prefer simplicity over cleverness.

If two solutions solve the same problem,

choose the one that is easier to understand.

---

# Rule 2

Code is written for humans.

The computer is secondary.

Readable code wins.

---

# Rule 3

Avoid premature optimization.

Don't optimize before measuring.

---

# Rule 4

Every file has one responsibility.

One file.

One purpose.

---

# Rule 5

Functions should do one thing.

If a function needs scrolling,

it's probably too long.

Target

10–30 lines.

---

# Rule 6

Avoid nested logic.

Prefer

Early Return

Guard Clauses

Small Functions

---

# Rule 7

Never duplicate business logic.

Extract it once.

Reuse everywhere.

---

# Rule 8

UI never contains business logic.

Business logic belongs inside

Services

Actions

Utilities

Repositories

Never inside components.

---

# Rule 9

Components should stay dumb.

Components render.

Services think.

---

# Rule 10

Never fetch directly inside deeply nested components.

Pages call data.

Components receive props.

---

# Folder Structure

src/

app/

components/

features/

lib/

services/

hooks/

types/

constants/

utils/

styles/

---

# Components

Keep components under

250 lines.

Split early.

---

# Pages

Pages orchestrate.

Components render.

Services execute.

---

# Naming

Good

createWorkspace()

Bad

handleData()

---

Good

ContentCard

Bad

Card2

---

Variables

Use meaningful names.

Avoid

data

temp

item

obj

---

Constants

ALL_CAPS

DEFAULT_LIMIT

MAX_UPLOAD_SIZE

---

Types

PascalCase

Workspace

Campaign

MonthlyPlan

ContentItem

---

Interfaces

Never use

IWorkspace

Use

Workspace

---

Boolean Variables

Always read like questions.

isLoading

hasPermission

canPublish

isOwner

---

Never

loadingFlag

check

value2

---

# State Management

Global state only when truly shared.

Otherwise

local state.

---

Never duplicate state.

One source of truth.

---

# API Rules

One API function

One responsibility.

Never return inconsistent shapes.

Always

Success

Data

Error

---

# Error Handling

Never ignore errors.

Never leave

catch {}

Always

Log

Notify

Recover

---

# Async

Always use

async/await

Avoid nested promises.

---

# Validation

Frontend validates UX.

Backend validates security.

Never trust frontend validation.

---

# Forms

Use schemas.

Validation should never live inside UI.

---

# Magic Numbers

Never.

Bad

padding: 17px

Good

spacing.lg

---

# Hardcoded Strings

Move reusable text to constants.

---

# Styling

No inline styles.

Use reusable utility classes.

---

# Design Tokens

Never hardcode

Colors

Radius

Spacing

Typography

Animation

Everything comes from the Design System.

---

# Icons

Use one icon library.

Never mix libraries.

---

# Data Structure Philosophy

The database should represent business concepts.

Not screens.

---

Good

Workspace

Campaign

Strategy

Plan

Content

CalendarEvent

---

Bad

DashboardCard

SidebarWidget

---

# Relationships

Workspace

↓

Strategy

↓

Planning

↓

Campaign

↓

Content

↓

Calendar Event

↓

Publishing

↓

Analytics

Everything belongs to a Workspace.

---

# Soft Delete

Never permanently delete business data.

Use

deletedAt

---

# IDs

UUID everywhere.

Never incremental IDs.

---

# Dates

Always UTC.

Convert on display only.

---

# Files

Metadata lives in database.

Files live in Cloudinary.

Never store media inside the database.

---

# Database Rules

Normalize first.

Denormalize only when necessary.

---

Avoid

JSON columns

unless absolutely needed.

---

Indexes

Index

workspaceId

userId

status

createdAt

campaignId

---

# Security

Never trust client input.

Always verify

Workspace ownership

Permissions

Membership

---

# Permissions

Every request checks

Authentication

↓

Workspace

↓

Permission

↓

Action

---

# Logging

Log

Errors

Publishing

Authentication

Billing

Never log secrets.

---

# Environment Variables

Never hardcode

API Keys

URLs

Secrets

---

# Performance

Lazy load pages.

Virtualize large lists.

Optimize images.

Cache intelligently.

---

# AI Rules

AI never writes directly.

AI always returns suggestions.

The user confirms.

---

# Testing Philosophy

Test

Business logic

Utilities

Critical flows

Do not waste time testing UI pixels.

---

# Documentation

Every feature should explain

Purpose

Input

Output

Dependencies

---

# MVP Rule

If a feature requires

Microservices

Event Bus

CQRS

Redis

Kafka

Message Queue

Ask one question.

Do we actually need it today?

If not

Don't build it.

---

# Final Rule

Every new feature must answer

Does this reduce the user's work?

If the answer is no,

don't build it.
