# Contributing to ArduBlocks

Thank you for your interest in contributing to **ArduBlocks**. We welcome contributions of all kinds: reporting bugs, improving documentation, designing new blocks, adding device definitions, or writing core code.

---

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md). Please treat all community members with respect and professionalism.

---

## How to Contribute

### Reporting Bugs

Before creating a bug report:

1. Search [existing issues](https://github.com/StrableD/ardublocks/issues) to avoid duplicates.
2. Review the [README](../README.md) and [Documentation Hub](../docs/README.md).
3. Submit using the [Bug Report Form](./ISSUE_TEMPLATE/bug_report.yml) with reproduction steps, environment details, and relevant logs.

### Suggesting Features

- Submit proposals using the [Feature Request Form](./ISSUE_TEMPLATE/feature_request.yml).
- For early brainstorming and design discussions, visit [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions).

---

## Development Setup

### Prerequisites

- **Go**: `>= 1.27`
- **Node.js**: `>= 20.x`
- **npm**: `>= 10.x`
- **Wails v3 CLI (`wails3`)**: Required to execute tasks (`go install github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0`). Standalone `task` is not supported.
- **Git**

### Installation

```bash
# Clone the repository
git clone https://github.com/StrableD/ardublocks.git
cd ardublocks

# Install npm dependencies
npm ci
```

---

## Common Development Commands

Run all tasks from the repository root using `wails3 task <name>`:

| Command | Description |
| :--- | :--- |
| `wails3 task dev:desktop` | Run desktop app in live-development mode (Hot Reload) |
| `wails3 task dev:web` | Run web server in live-development mode (`http://localhost:8080`) |
| `wails3 task build:desktop` | Build standalone desktop native binary |
| `wails3 task build:web` | Build standalone web server binary |
| `wails3 task check` | Run Biome linting and TypeScript type checking |
| `wails3 task test:unit` | Run unit tests across Go backend and frontend |
| `wails3 task test:integration` | Run integration tests across Go backend and frontend |
| `wails3 task test:extensions` | Run extensions domain test suite |
| `wails3 task test:devices` | Run devices domain schema integrity tests |
| `wails3 task test:stress:backend` | Run Go backend concurrency/stress tests with `-race` |
| `wails3 task test:coverage` | Run test suite with Go `-race` and Vitest v8 coverage |
| `wails3 task test:ci` | Run full automated CI pipeline (check and coverage across all domains) |
| `wails3 task test:e2e` | Run Playwright end-to-end browser tests |
| `wails3 task version:verify` | Verify version consistency across all build manifests |

---

## Architecture and Tri-Domain Structure

ArduBlocks enforces a tri-domain separation:

1. **Core Application (`packages/*`, `apps/ardublocks`)**:
   - Go backend services (`arduino-cli`, `devices`, `extensions`, `logging`, `core`).
   - Svelte 5 frontend UI (`packages/ui`).
   - Unified desktop webview and headless web server (`apps/ardublocks`).
2. **Extensions Domain (`extensions/*`)**:
   - Built-in and first-party block extensions with on-the-fly bundling.
   - Tested independently from core application coverage.
3. **Devices Domain (`devices/*`)**:
   - Board definitions, pin configurations, and capability metadata.
   - Validated via strict JSON schema integrity tests.

For architectural and service details, see the [Documentation Hub](../docs/README.md) and [Wails Service Bindings Guide](../docs/api/README.md).

---

## Pull Request Checklist

Before submitting a pull request:

- [ ] Linting and type checking pass (`wails3 task check`).
- [ ] Unit and integration tests pass (`wails3 task test:unit`, `wails3 task test:integration`).
- [ ] Domain suites pass (`wails3 task test:extensions`, `wails3 task test:devices`).
- [ ] Race detector passes for Go backend changes (`go test -race ardublocks/packages/...`).
- [ ] New functionality and edge cases include automated tests.
- [ ] Commits follow Conventional Commits (e.g., `feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- [ ] PR summary clearly explains the problem, solution, and verification steps.
