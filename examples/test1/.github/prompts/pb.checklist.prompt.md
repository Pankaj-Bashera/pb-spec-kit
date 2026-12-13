---
name: pb.checklist
description: Generate a verification checklist to validate completeness, security, and edge-case coverage.
---

# Execution Rules

## 1. Prerequisite Gate
Verify `specs/<slug>/spec.md` exists. Read `plan.md` and `.pb/constitution.md` if present.
- **If `spec.md` is missing:** Stop and instruct the user to run `/pb.specify` first.

## 2. Build Verification Checklist
Write `specs/<slug>/checklist.md` containing pass/fail `- [ ]` criteria grouped by:
- **Requirement Completeness:** Are all `FR-*` and `NFR-*` unambiguous and testable?
- **Edge Cases & Resilience:** Empty inputs, concurrency, retries, partial failures.
- **Security & Constitution Compliance:** Auth, validation, forbidden patterns.
- **Acceptance Criteria:** Concrete user-observable checks required before sign-off.

Each checklist item must be framed as a verifiable check, not a vague reminder.

## 3. Handoff
Report `specs/<slug>/checklist.md` and recommend running `/pb.analyze` to cross-check all artifacts before coding.