# Task Execution Rules

Version: 1.0

Status: Required

This document defines how every task must be executed inside MarketOS.

These rules are mandatory.

Never skip them.

---

# Core Principle

Never start coding immediately.

Think first.

Plan first.

Validate first.

Implement second.

Verify third.

Deliver last.

Code is the final step.

Thinking is the first one.

---

# Rule 1

Understand the task completely.

Before writing code,

identify

• the problem

• the expected result

• affected modules

• dependencies

• risks

Never assume.

---

# Rule 2

Deep Thinking Mode

Before implementation,

perform a complete engineering analysis.

Ask yourself

What will change?

What can break?

Which files are affected?

Should this feature reuse existing code?

Can this be simplified?

Would another implementation be cleaner?

Never rush into coding.

---

# Rule 3

Planning First

Before touching any file,

produce an implementation plan.

The plan must include

Current State

Target State

Files to modify

New files

Deleted files

Database changes

API changes

UI changes

Risk assessment

Estimated implementation order

Only after the plan is complete,

begin implementation.

---

# Rule 4

Search before creating.

Never create

Component

Utility

Hook

Service

Composable

Helper

if one already exists.

Reuse first.

Create second.

---

# Rule 5

Understand existing architecture.

Every new feature must follow

Folder Structure

Design System

UI Rules

Development Rules

Permissions

Naming Convention

Never invent a new pattern.

---

# Rule 6

Break work into small steps.

Think

Task

↓

Subtasks

↓

Implementation

↓

Verification

Never build everything at once.

---

# Rule 7

One responsibility per commit.

Do not mix

Refactoring

Bug Fixes

Features

Styling

Database changes

Keep changes isolated.

---

# Rule 8

Predict side effects.

Before changing code,

identify

What depends on this?

What may break?

What should be retested?

---

# Rule 9

Never trust yourself.

Assume the implementation contains bugs.

Prove it works.

---

# Rule 10

Self Review

After implementation,

review your own code.

Check

Architecture

Naming

Readability

Performance

Security

Accessibility

UI consistency

Dead code

Duplicated logic

Unused imports

Console logs

Temporary code

Everything.

---

# Rule 11

Mock Testing

Before delivering,

simulate real user behavior.

Test

Happy Path

Empty State

Loading

Error

Edge Cases

Invalid Input

Permission Denied

Network Failure

Large Dataset

Small Dataset

Mobile Layout

Keyboard Navigation

If any scenario fails,

the task is NOT complete.

---

# Rule 12

Regression Check

Every implementation must answer

What existing features might break?

Test them.

Never assume.

---

# Rule 13

Visual QA

Compare implementation against

Design System

UI Rules

Spacing

Typography

Colors

Responsiveness

Hover

Focus

Animation

Nothing should feel inconsistent.

---

# Rule 14

Performance Check

Verify

No unnecessary renders

No duplicated requests

No unnecessary state

No memory leaks

No large bundle increase

No blocking UI

---

# Rule 15

Security Check

Verify

Permissions

Workspace ownership

Input validation

Authentication

Authorization

Never trust frontend.

---

# Rule 16

Clean Code Check

Remove

Dead code

Unused variables

Unused imports

Commented code

Temporary logs

Debug code

TODOs

Before delivery.

---

# Rule 17

Production Mindset

Never say

"It works."

Instead prove

It works.

Under which conditions?

What limitations remain?

What was intentionally excluded?

---

# Rule 18

Task Completion Criteria

A task is NOT finished until

✓ Feature works

✓ Existing features still work

✓ No TypeScript errors

✓ No ESLint errors

✓ No console errors

✓ No runtime errors

✓ Responsive

✓ Accessible

✓ Matches Design System

✓ Matches UI Rules

✓ Business Rules respected

✓ Permissions verified

✓ Self-reviewed

✓ Mock tested

Only then

mark the task complete.

---

# Rule 19

Final Report

Every completed task must include

Summary

Files Changed

Architecture Decisions

Potential Risks

Tests Performed

Remaining Limitations

Future Improvements

No vague answers.

---

# Rule 20

Never hide uncertainty.

If something is unknown,

say it.

If assumptions are made,

list them.

Never fake confidence.

---

# Engineering Workflow

Receive Task

↓

Understand Requirements

↓

Deep Analysis

↓

Architecture Review

↓

Implementation Plan

↓

Search Existing Code

↓

Implement

↓

Self Review

↓

Refactor

↓

Mock Test

↓

Regression Test

↓

Performance Check

↓

Security Check

↓

Visual QA

↓

Final Report

↓

Task Complete

---

# Definition of Done

A task is considered complete ONLY IF

The feature works.

The UX is polished.

The code follows project standards.

No regressions were introduced.

The implementation survives mock testing.

The implementation is production-ready.

If any condition is false,

the task is NOT complete.

---

# Final Principle

Never optimize for speed.

Optimize for correctness.

The first implementation should be the one you are proud to deploy.

Think like a Senior Engineer.

Deliver like a Product Engineer.
