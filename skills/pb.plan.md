---
name: pb.plan
description: Produce a technical architecture and file-level implementation plan from a clarified spec.
---

# Execution Rules

## 1. Prerequisite Gate
Verify both `.pb/constitution.md` and `specs/<slug>/spec.md` exist.
- **If either is missing:** Stop and tell the user to run `/pb.specify`.
- **If `spec.md` still has `[NEEDS CLARIFICATION]` markers:** Warn the user and recommend running `/pb.clarify` first, unless they explicitly instruct you to proceed with assumptions.

## 2. Codebase Reconnaissance
Inspect the existing repository structure, dependencies, and patterns relevant to `spec.md` so the plan integrates cleanly with real files and symbols.

## 3. Generate Plan
Read `.pb/templates/plan-template.md` and write `specs/<slug>/plan.md`:
- Map every requirement (`FR-*`, `NFR-*`) to concrete modules, interfaces, and file changes.
- Verify every technical decision against `.pb/constitution.md`. Flag any unavoidable conflict explicitly.
- Keep the plan focused on architecture and contracts, not full code dumps.

## 4. Handoff
Report the created `specs/<slug>/plan.md` and instruct the user to run `/pb.tasks` (or `/pb.checklist` if they want a requirements quality check first).