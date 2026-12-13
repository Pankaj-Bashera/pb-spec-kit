---
name: pb.tasks
description: Break down plan.md into an ordered, dependency-tracked task list for implementation.
---

# Execution Rules

## 1. Prerequisite Gate
Verify `specs/<slug>/spec.md` and `specs/<slug>/plan.md` exist.
- **If missing:** Stop and instruct the user to run `/pb.plan` first.

## 2. Decompose into Atomic Tasks
Read `.pb/templates/tasks-template.md`, `spec.md`, and `plan.md`. Write `specs/<slug>/tasks.md` following these rules:
- Each task gets a sequential ID (`T001`, `T002`, ...) and a Markdown checkbox `- [ ]`.
- Each task must reference exact file path(s) and be small enough to implement and verify independently.
- Group tasks into logical phases (Setup, Core Logic, Integration, Tests).
- Annotate explicit dependencies with `(Depends on: T001)` and mark independent tasks that can be done in any order with `[P]`.
- Ensure every `FR-*`, `NFR-*`, and edge case in `spec.md` is covered by at least one implementation task and one test task.

## 3. Handoff
Report the total task count in `specs/<slug>/tasks.md` and instruct the user to run `/pb.analyze` before `/pb.implement`.