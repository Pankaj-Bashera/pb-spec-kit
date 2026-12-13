---
name: pb.implement
description: Execute tasks.md step-by-step while adhering to plan.md and constitution.md.
---

# Execution Rules

## 1. Prerequisite Gate
Verify `.pb/constitution.md`, `specs/<slug>/plan.md`, and `specs/<slug>/tasks.md` exist.
- **If any file is missing:** Stop and instruct the user to run the missing upstream skill.
- If `specs/<slug>/checklist.md` exists, read it as your final verification criteria.

## 2. Controlled Execution Loop
Process unchecked tasks (`- [ ]`) in `specs/<slug>/tasks.md` phase by phase in dependency order:
1. Announce the task ID and target file(s).
2. Implement the change strictly following `plan.md` and `.pb/constitution.md`.
3. Run relevant build, lint, or test commands to verify the task.
4. Mark the completed task as `- [x]` in `specs/<slug>/tasks.md` immediately after verification passes.
5. If a task is blocked or reveals a flaw in `plan.md`, pause, report the blocker, and ask the user before deviating from the plan.

## 3. Final Verification
After all tasks in `tasks.md` are checked off:
- Run the full test suite.
- Verify every item in `specs/<slug>/checklist.md` (if present) and check them off.
- Summarize changed files, test results, and any follow-up notes.