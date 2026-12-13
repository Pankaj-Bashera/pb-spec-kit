# PB Spec Kit

> Turn feature ideas into clear specifications, executable plans, and verified implementation tasks.

**PB Spec Kit** is a lightweight, agent-friendly toolkit for spec-driven development. It installs reusable AI workflows and structured templates into your repository, helping coding agents follow a consistent process from first requirements to final implementation.

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

<details>
<summary>🎬 <strong>Watch Demo</strong></summary>

https://github.com/user-attachments/assets/972cee06-b4f7-4a3e-acab-d28cfc2e66aa

</details>

## Why PB Spec Kit?

- **Structured by design** — separates requirements, planning, tasks, and implementation.
- **Agent agnostic** — supports GitHub Copilot, Claude, Cursor, and general agent skill layouts.
- **Constitution-first** — captures project rules once and applies them throughout the workflow.
- **Built for review** — generates explicit checkpoints for ambiguities, quality checks, and cross-artifact analysis.
- **Small and portable** — zero external dependencies; just Node.js, Markdown workflows, and a copy-once CLI.

## Quick Start

Run directly from GitHub inside the root of your project using `npx` (no global install required):

```bash
npx github:Pankaj-Bashera/pb-spec-kit init
```

This defaults to GitHub Copilot. To target a different AI agent:

```bash
npx github:Pankaj-Bashera/pb-spec-kit init --agent claude
npx github:Pankaj-Bashera/pb-spec-kit init --agent cursor
npx github:Pankaj-Bashera/pb-spec-kit init --agent agents
```

Re-running `init` updates your skills and `.pb/templates/` to the latest version without overwriting `.pb/constitution.md` or existing `specs/` folders.

### Supported Agents

| Agent | Installed skills | Templates |
| --- | --- | --- |
| `copilot` | `.github/prompts/*.prompt.md` | `.pb/templates/` |
| `claude` | `.claude/commands/*.md` | `.pb/templates/` |
| `cursor` | `.cursor/commands/*.md` | `.pb/templates/` |
| `agents` | `.agents/skills/<skill>/SKILL.md` | `.pb/templates/` |

### Local Installation (Optional)

If you want `pb-spec` available globally from a local clone:

```bash
git clone https://github.com/Pankaj-Bashera/pb-spec-kit.git
cd pb-spec-kit
npm link
```

Then run `pb-spec init` in any project directory.

## Your Workflow

PB Spec Kit uses a guided, one-step-at-a-time workflow:

```text
Idea
  |
  v
/pb.specify ----> specification (and constitution on first run)
  |
  v
/pb.clarify ----> resolved requirements (optional, if ambiguities exist)
  |
  v
/pb.plan -------> implementation plan
  |
  v
/pb.tasks ------> executable task list
  |
  v
/pb.checklist --> verification criteria (optional)
  |
  v
/pb.analyze ----> consistency review
  |
  v
/pb.implement --> built and tested feature
```

Start by describing what you want to build:

```text
/pb.specify Add passwordless sign-in with magic links
```

Then follow the handoff prompts produced by each skill. The workflow keeps implementation details out of specifications and keeps all plans and code aligned with the project constitution.

## Available Skills

| Skill | Purpose |
| --- | --- |
| `/pb.specify` | Creates or updates the feature specification and initializes the project constitution when it is missing. |
| `/pb.clarify` | Finds ambiguous requirements and resolves them interactively. |
| `/pb.plan` | Produces an implementation plan grounded in the constitution and repository stack. |
| `/pb.tasks` | Breaks the plan into ordered, implementation-sized tasks. |
| `/pb.checklist` | Builds measurable completeness, edge-case, security, and acceptance checks. |
| `/pb.analyze` | Cross-checks the specification, plan, tasks, and project rules for gaps or contradictions. |
| `/pb.implement` | Executes tasks in dependency order and verifies work before marking tasks complete. |

## Example Output

See a complete end-to-end run in [`examples/test1/`](./examples/test1) building API rate-limiting middleware from scratch — including a real `/pb.analyze` catch that flagged unbounded in-memory bucket growth before implementation:

- [Constitution](./examples/test1/.pb/constitution.md) — project stack, constraints, and testing rules
- [Specification](./examples/test1/specs/001-api-rate-limiting/spec.md) — requirements, edge cases, and clarified decisions
- [Technical Plan](./examples/test1/specs/001-api-rate-limiting/plan.md) — architecture, store interface, and file impact map
- [Task List](./examples/test1/specs/001-api-rate-limiting/tasks.md) — ordered, dependency-tracked implementation tasks
- [Checklist](./examples/test1/specs/001-api-rate-limiting/checklist.md) — security, capacity, and acceptance verification checks

## Generated Project Structure

```text
your-project/
├── .pb/
│   ├── constitution.md
│   └── templates/
│       ├── constitution-template.md
│       ├── plan-template.md
│       ├── spec-template.md
│       └── tasks-template.md
├── .github/
│   └── prompts/
│       └── pb.*.prompt.md
└── specs/
    └── 001-feature-name/
        ├── spec.md
        ├── plan.md
        ├── tasks.md
        └── checklist.md
```

The constitution captures project-wide rules such as architecture, testing expectations, security constraints, and prohibited patterns. Specifications describe **what** and **why**; plans and tasks explain **how**.

## CLI Reference

```text
Usage: pb-spec init [--agent <copilot|claude|cursor|agents>]
```

| Command | Description |
| --- | --- |
| `pb-spec init` | Installs the toolkit for GitHub Copilot. |
| `pb-spec init --agent claude` | Installs Claude command files. |
| `pb-spec init --agent cursor` | Installs Cursor command files. |
| `pb-spec init --agent agents` | Installs nested agent skill directories. |
| `pb-spec --help` | Displays CLI usage. |

*(Prefix commands with `npx github:Pankaj-Bashera/pb-spec-kit` if not installed locally via `npm link`.)*

## Requirements

- Node.js 18 or newer
- A supported AI coding agent
- A repository with write access for the generated files

## Contributing

Contributions are welcome. To contribute:

1. Update or add an appropriate skill in `skills/`.
2. Update the matching template in `templates/` when the workflow needs it.
3. Keep CLI installation behavior in sync with `cli/index.js`.
4. Test initialization in a temporary repository before opening a pull request.

## License

Licensed under the [MIT License](./LICENSE).