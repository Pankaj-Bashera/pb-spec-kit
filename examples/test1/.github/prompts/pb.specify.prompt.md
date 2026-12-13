---
name: pb.specify
description: Create or update a feature specification and auto-initialize the project constitution if missing.
---

# Execution Rules

## 1. Prerequisite Gate: Constitution
Check if `.pb/constitution.md` exists at the repository root.
- **If missing:** Inspect the repository (manifest files, directory layout, configs) to infer the tech stack and conventions. Generate `.pb/constitution.md` using `.pb/templates/constitution-template.md`. Present a brief summary of what was generated and ask the user to confirm or request edits before proceeding to the spec.
- **If present:** Read `.pb/constitution.md` and treat all rules inside as non-negotiable constraints.

## 2. Feature Workspace
- Determine the next sequential feature folder inside `specs/` (e.g., `specs/001-<short-slug>/`), or reuse the active folder if updating an existing feature.
- Create `specs/<slug>/` if it does not exist.

## 3. Write Specification
- Read `.pb/templates/spec-template.md`.
- Write `specs/<slug>/spec.md` based on the user's prompt and `.pb/constitution.md`.
- Focus strictly on **what** and **why** — do not prescribe low-level implementation details.
- Tag any genuine ambiguity with `[NEEDS CLARIFICATION: <specific question>]`. Limit to at most 5 high-impact questions.

## 4. Handoff
Report the path to `specs/<slug>/spec.md`.
- If `[NEEDS CLARIFICATION]` tags exist, tell the user to run `/pb.clarify`.
- Otherwise, tell the user to run `/pb.plan`.