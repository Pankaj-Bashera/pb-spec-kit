---
name: pb.clarify
description: Resolve ambiguities and edge cases in the active feature spec.
---

# Execution Rules

## 1. Prerequisite Gate
Locate the active feature folder in `specs/` and verify `spec.md` exists.
- **If missing:** Stop and instruct the user to run `/pb.specify` first.

## 2. Analyze Ambiguities
Read `specs/<slug>/spec.md` and `.pb/constitution.md`.
- Collect all `[NEEDS CLARIFICATION]` markers plus any hidden gaps in error handling, permissions, data boundaries, or acceptance criteria.
- If no ambiguities remain, set `Status: Clarified` in `spec.md` and skip to Handoff.

## 3. Interactive Resolution
Ask the user concise, numbered questions (maximum 5 at a time). For each question, propose a sensible default option labeled `(Recommended)`.

## 4. Update Spec
Once the user answers:
- Fold each decision directly into the relevant sections of `specs/<slug>/spec.md`.
- Remove resolved `[NEEDS CLARIFICATION]` tags.
- Update `Status` to `Clarified` when zero tags remain.

## 5. Handoff
Confirm the updated sections in `spec.md` and instruct the user to run `/pb.plan`.