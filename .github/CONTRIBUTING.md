# Contributing to Ardublocks

Thank you for your interest in contributing to **Ardublocks**! We welcome contributions of all kinds—reporting bugs, improving documentation, designing new blocks, adding device definitions, or writing core code.

---

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md). Please treat all community members with respect and kindness.

---

## How Can I Contribute?

### Reporting Bugs
Before creating a bug report:
1. Search [existing issues](https://github.com/StrableD/ardublocks/issues) to avoid duplicates.
2. Check the [FAQ](../docs/FAQ.md) and [Troubleshooting Guide](../docs/TROUBLESHOOTING.md).
3. Submit using our [Bug Report Template](./ISSUE_TEMPLATE/bug_report.md) with reproduction steps, environment details, and relevant logs.

### Suggesting Features
- Submit proposals using the [Feature Request Template](./ISSUE_TEMPLATE/feature_request.md).
- For early brainstorming and discussions, visit [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions).

---

## Development Setup

### Prerequisites
- **Go**: >= 1.26
- **Node.js**: >= 20.x
- **npm**: >= 10.x
- **Task**: [Taskfile runner](https://taskfile.dev) (or Wails v3 CLI: `wails3 task`)
- **Git**

### Installation
```bash
# Clone the repository
git clone https://github.com/StrableD/ardublocks.git
cd ardublocks

# Install npm dependencies
npm install

# Bundle initial embedded assets
task bundle:assets
```

---

## Common Development Commands

All tasks can be executed via `task <name>` or `wails3 task <name>`:

| Command | Description |
| :--- | :--- |
| `task dev:desktop` | Run desktop app in live-development mode (Hot Reload) |
| `task dev:web` | Run web server in live-development mode (`http://localhost:8080`) |
| `task build:desktop` | Build standalone desktop native binary |
| `task build:web` | Build standalone web server binary |
| `task check` | Run Biome linting and TypeScript type checking |
| `task test:unit` | Run unit tests across Go backend and frontend |
| `task test:integration` | Run integration tests across Go backend and frontend |
| `task test:extensions` | Run extensions domain test suite |
| `task test:devices` | Run devices domain schema integrity tests |
| `task test:coverage` | Run full test suite with Go `-race` and Vitest v8 coverage |
| `task test:ci` | Run full automated CI pipeline (check, coverage, race, devices, extensions) |
| `task test:e2e` | Run Playwright end-to-end browser tests |

---

## Architecture & Tri-Domain Structure

Ardublocks enforces a clean tri-domain separation:
1. **Core Application (`packages/*`, `apps/ardublocks`)**:
   - Go backend services (`arduino-cli`, `devices`, `extensions`, `logging`, `core`).
   - Svelte 5 frontend UI (`packages/ui`).
   - Unified desktop webview and headless web server (`apps/ardublocks`).
2. **Extensions Domain (`extensions/*`)**:
   - Built-in and first-party block extensions with on-the-fly bundling.
   - Tested independently from core application coverage.
3. **Devices Domain (`devices/*`)**:
   - Board definitions, pin configurations, and capability metadata.
   - Validated via strict JSON schema integrity tests without type suppressions.

For in-depth architectural details, refer to the [Architecture Guide](../docs/developer/architecture.md).

---

## Pull Request Checklist

Before submitting a pull request:
- [ ] Code compiles without errors (`task check`).
- [ ] Biome linting passes cleanly (`task lint`).
- [ ] Unit and integration tests pass (`task test:unit`, `task test:integration`).
- [ ] Race detector passes for Go backend changes (`go test -race ardublocks/packages/...`).
- [ ] Coverage meets or exceeds the project ratchet floor (≥85% overall, ≥80% per package).
- [ ] New functionality and edge cases include corresponding automated tests (TDD).
- [ ] Commits follow Conventional Commits (e.g., `feat:`, `fix:`, `test:`, `docs:`, `refactor:`).
- [ ] PR description is completed using the [Pull Request Template](./PULL_REQUEST_TEMPLATE.md).
