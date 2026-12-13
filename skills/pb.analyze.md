---
name: pb.analyze
description: Perform a read-only cross-artifact consistency and constitution compliance audit.
---

# Execution Rules

## 1. Prerequisite Gate
Verify `.pb/constitution.md`, `specs/<slug>/spec.md`, `specs/<slug>/plan.md`, and `specs/<slug>/tasks.md` all exist.
- **If any file is missing:** Stop and list which upstream skill (`/pb.specify`, `/pb.plan`, or `/pb.tasks`) must be run first.

## 2. Read-Only Audit
Do **not** modify any files. Cross-check all artifacts and report findings categorized by severity (`CRITICAL`, `WARNING`, `INFO`):
- **Constitution Violations:** Any design choice in `plan.md` or `tasks.md` that breaks `.pb/constitution.md` (`CRITICAL`).
- **Coverage Gaps:** Requirements in `spec.md` missing from `plan.md` or `tasks.md` (`CRITICAL`).
- **Scope Creep:** Tasks in `tasks.md` not traceable to `spec.md` or `plan.md` (`WARNING`).
- **Ordering Issues:** Broken task dependencies or missing test tasks (`WARNING`).
- **Ambiguities:** Remaining `[NEEDS CLARIFICATION]` tags or vague acceptance criteria (`CRITICAL`).

## 3. Output Format
Present a concise Markdown table of findings (`Severity | Artifact | Issue | Suggested Fix`) followed by a clear **Ready to Implement: YES / NO** verdict.

## 4. Handoff
- If `CRITICAL` issues exist, tell the user which artifact to fix before running `/pb.implement`.
- If clean, instruct the user to run `/pb.implement`.