# MarketOS — Master Context

Version: 2.0

Status: Source of Truth

Last Updated: July 2026

---

# Executive Summary

MarketOS is an AI-powered operating system for marketing teams.

It replaces fragmented marketing workflows by bringing strategy, planning, content creation, publishing, collaboration, and brand management into one unified workspace.

MarketOS is NOT a social media scheduling tool.

Publishing is one feature.

The Workspace is the product.

---

# Mission

Reduce context switching for marketing professionals.

Users should no longer need to jump between

• Google Docs

• Google Sheets

• Notion

• WhatsApp

• Canva

• Meta Business Suite

to complete one marketing workflow.

Everything should happen inside one workspace.

---

# Vision

MarketOS becomes the default operating system for freelancers, agencies and marketing teams.

Every client has one workspace.

Every marketing decision starts and ends inside MarketOS.

---

# Product Philosophy

MarketOS replaces workflows.

Not applications.

Every feature should remove one external tool from the user's daily workflow.

Every new feature must answer one question:

"What external tool does this replace?"

---

# Core Principles

• Workspace First

• AI Native

• Simplicity over Complexity

• Fast MVP

• Beautiful but Functional

• Human-Centered

• Workflow Driven

• Collaboration Ready

---

# Target Users

Primary

• Freelancers

• Social Media Managers

• Marketing Agencies

Secondary

• Small Businesses

• Startups

• Internal Marketing Teams

---

# Problems We Solve

Marketing teams waste time switching between multiple tools.

Typical workflow today

Google Docs

↓

Google Sheets

↓

Canva

↓

WhatsApp

↓

Meta Business

↓

Google Drive

↓

ChatGPT

↓

Reporting

MarketOS combines this workflow into one place.

---

# Core Workflow

Client

↓

Strategy

↓

Planning

↓

Content Studio

↓

Calendar

↓

Publishing

↓

Insights

↓

Improve Strategy

(loop)

---

# Information Architecture

Dashboard

Strategy

Planning

Studio

Calendar

Publish

Insights

Brand

Settings

---

# Page Responsibilities

Dashboard

Project overview and daily activity.

Strategy

Business goals, audience, positioning and messaging.

Planning

Monthly planning, campaigns and content pillars.

Studio

Create, edit and organize content.

Calendar

Schedule and organize content visually.

Publish

Connect platforms and publish content.

Insights

Measure performance and improve future planning.

Brand

Brand assets, guidelines and documentation.

Settings

Workspace configuration.

---

# Product Differentiation

MarketOS competes on workflow.

Not publishing.

Publishing platforms already exist.

MarketOS wins because planning, strategy, collaboration and execution happen in one place.

---

# AI Philosophy

AI assists.

AI never replaces decision making.

AI provides

Suggestions

Ideas

Content

Planning

Analysis

Recommendations

The user always approves the final result.

---

# MVP Scope

Included

Workspace

Authentication

Strategy

Planning

Content Studio

Calendar

Brand Hub

Basic Publishing

Internal Analytics

Media Library

AI Assistant

Excluded

Advanced Analytics

Team Billing

Approval Workflow

Enterprise Features

Automation Engine

Public API

---

# Roles

Platform Owner

Controls the entire platform.

Workspace Owner

Owns a workspace.

Editor

Creates and edits content.

Viewer

Read-only access.

---

# Design Principles

Warm and minimal interface.

Soft background colors.

Comfortable spacing.

Large typography hierarchy.

Rounded corners.

Low visual noise.

Focus on work instead of decoration.

---

# UI Principles

One Page = One Responsibility.

No dead ends.

Autosave everywhere.

Skeletons instead of spinners.

Drawers instead of unnecessary modals.

Maximum three clicks for common actions.

Everything should answer

"What should I do next?"

---

# Development Principles

Readable code.

Simple architecture.

Feature-first organization.

No duplicated logic.

Business logic separated from UI.

No premature optimization.

Every feature belongs to a Workspace.

---

# Technical Stack

Frontend

Next.js

Backend

Supabase

Database

PostgreSQL (Supabase)

Storage

Cloudinary

Hosting

Cloudflare

AI

NaraRouter

Authentication

Supabase Auth

Future Backend

NestJS

---

# Storage Strategy

Structured data

Supabase PostgreSQL

Media

Cloudinary

Documents

Cloudinary

Metadata

Supabase

---

# Security

Authentication required.

Workspace isolation.

Role-based permissions.

Soft delete.

Audit logging.

Environment variables only.

---

# Business Rules

Everything belongs to a Workspace.

Nothing exists outside a Workspace.

Users only access resources they own or are invited to.

Publishing never deletes content.

AI never changes content automatically.

---

# Success Metrics

Users open MarketOS every day.

Users stop using Google Docs for strategy.

Users stop using Google Sheets for planning.

Users stop using WhatsApp for content review.

Users spend most of their workday inside MarketOS.

---

# Roadmap

Phase 1

Foundation

Phase 2

Strategy & Planning

Phase 3

Content Workflow

Phase 4

Publishing & AI

Phase 5

Insights & Growth

---

# Long-Term Vision

MarketOS becomes the operating system for marketing work.

Publishing becomes one module among many.

The platform evolves into the central workspace where marketing teams plan, create, collaborate, publish and analyze without leaving the product.

---

# Engineering Workflow

Think

↓

Plan

↓

Implement

↓

Review

↓

Mock Test

↓

Regression Test

↓

Deliver

---

# Definition of Done

A task is complete only when

✓ Planned

✓ Implemented

✓ Reviewed

✓ Tested

✓ Responsive

✓ Accessible

✓ Production Ready

---

# Source of Truth

This document defines the identity of MarketOS.

If any future decision conflicts with this document,

this document wins.

Detailed implementation rules live in the supporting documentation.
