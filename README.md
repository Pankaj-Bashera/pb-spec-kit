# PB Spec Kit

> Turn feature ideas into clear specifications, executable plans, and verified implementation tasks.

**PB Spec Kit** is a lightweight, agent-friendly toolkit for spec-driven development. It installs reusable AI workflows and structured templates into your repository, helping coding agents follow a consistent process from first requirements to final implementation.

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why PB Spec Kit?

- **Structured by design** — separates requirements, planning, tasks, and implementation.
- **Agent agnostic** — supports GitHub Copilot, Claude, Cursor, and general agent skill layouts.
- **Constitution-first** — captures project rules once and applies them throughout the workflow.
- **Built for review** — generates explicit checkpoints for ambiguities, quality checks, and cross-artifact analysis.
- **Small and portable** — just Node.js, Markdown workflows, and a copy-once CLI.

## Installation

### From npm

```bash
npm install -g pb-spec-kit
```

### From a local checkout

```bash
cd pb-spec-kit
npm install
npm link
```

## Quick Start

Initialize PB Spec Kit in the root of your project:

```bash
pb-spec init
```

This is the GitHub Copilot default. To target a different AI agent:

```bash
pb-spec init --agent claude
pb-spec init --agent cursor
pb-spec init --agent agents
```

The available agents are:

| Agent | Installed skills | Templates |
| --- | --- | --- |
| `copilot` | `.github/prompts/*.prompt.md` | `.pb/templates/` |
| `claude` | `.claude/commands/*.md` | `.pb/templates/` |
| `cursor` | `.cursor/commands/*.md` | `.pb/templates/` |
| `agents` | `.agents/skills/<skill>/SKILL.md` | `.pb/templates/` |

## Your Workflow

PB Spec Kit uses a guided, one-step-at-a-time workflow:

```text
Idea
  |
  v
/pb.specify ----> specification
  |
  v
/pb.clarify ----> resolved requirements
  |
  v
/pb.plan --------> implementation plan
  |
  v
/pb.tasks -------> executable task list
  |
  v
/pb.checklist ---> verification criteria
  |
  v
/pb.analyze -----> consistency review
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
        ├── checklist.md
        └── research.md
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