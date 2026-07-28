# MarketOS — Sprint Structure

---

## How Sprints Work

Each sprint corresponds to one phase from the execution roadmap.

A sprint is:
- Self-contained: produces a usable product increment
- Independent: references only the execution roadmap and the shared context
- Testable: every task has an acceptance criterion
- Runnable by an AI agent: the README contains all context needed

## Sprint Folder Structure

```
docs/phases/phase-XX/
  README.md     ← Sprint instructions (what to build)
  tasks.md      ← Task-level breakdown (how to build it)
  qa.md         ← QA checklist (verify it works)
```

## Sprint Template

Every sprint README follows this structure:

```markdown
# Phase XX — [Name]

## Goal
One sentence describing what the user can do after this phase.

## Dependencies
Which phases must be complete before this one.

## Components
List of components to build.

## Data Model
SQL migrations to run.

## Integration Points
How this phase connects to existing components.

## Acceptance Criteria
Checklist of pass/fail conditions.

## Estimated Time
XX days.
```

## How to Execute a Sprint

1. Read `MVP_PLAN.md` (understand WHY)
2. Read `docs/02-MVP_EXECUTION.md` (understand WHAT)
3. Read `docs/phases/phase-XX/README.md` (understand the SCOPE)
4. Read `docs/phases/phase-XX/tasks.md` (understand the TASKS)
5. Implement each task in order
6. Run `docs/phases/phase-XX/qa.md` (verify everything)
7. Mark phase complete

## When a Sprint is Complete

- All acceptance criteria pass
- QA checklist is fully green
- No console/TS/ESLint errors
- The increment is demo-able
