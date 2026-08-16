# Contributing to ArduBlocks

Thank you for your interest in contributing to **ArduBlocks**! We welcome contributions of all kinds—whether you are reporting bugs, improving documentation, designing new blocks, adding device support, or writing core code.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
  - [Reporting Bugs](#reporting-bugs)
  - [Suggesting Features](#suggesting-features)
  - [Improving Documentation](#improving-documentation)
- [Development Setup](#development-setup)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Project](#running-the-project)
  - [Building Targets](#building-targets)
  - [Testing and Linting](#testing-and-linting)
- [Project Architecture](#project-architecture)
- [Development Guidelines](#development-guidelines)
  - [Coding Standards](#coding-standards)
  - [TSDoc Documentation](#tsdoc-documentation)
  - [Adding New Features, Devices, or Extensions](#adding-new-features-devices-or-extensions)
  - [Git Commit & Branch Conventions](#git-commit--branch-conventions)
- [Submitting a Pull Request](#submitting-a-pull-request)
- [Getting Help](#getting-help)

---

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](.github/CODE_OF_CONDUCT.md). Please treat all community members with respect and kindness.

---

## How Can I Contribute?

### Reporting Bugs

Before creating a bug report, please:
1. Search the [existing issues](https://github.com/StrableD/ardublocks/issues) to see if the issue has already been reported.
2. Check the [FAQ](docs/FAQ.md) and [Troubleshooting Guide](docs/TROUBLESHOOTING.md).

When submitting a bug report, use our [Bug Report Template](.github/ISSUE_TEMPLATE/bug_report.md) and include:
- Clear steps to reproduce the issue
- Expected vs. actual behavior
- Hardware board and environment details (OS, browser/Electron, Node.js version)
- Relevant error logs and screenshots

### Suggesting Features

We welcome ideas for new blocks, board support, UI improvements, and workflow enhancements!
- Submit a feature proposal using the [Feature Request Template](.github/ISSUE_TEMPLATE/feature_request.md).
- Describe the problem you are solving, the proposed solution, and any alternatives considered.
- For open discussions and early brainstorming, visit [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions).

### Improving Documentation

Documentation improvements are always appreciated! Whether fixing typos, adding examples, or writing tutorials, you can submit changes directly via Pull Requests. See [`docs/`](docs/README.md) for the documentation index.

---

## Development Setup

### Prerequisites

- **Node.js**: `v20.x` or later
- **npm**: `v10.x` or later
- **Git**
- **Browser** (for Web target): Chromium-based browser (Chrome, Edge, Opera) with Web Serial and WebUSB support enabled.
- **Linux Users**: Ensure your user account is added to the `dialout` group to access serial ports:
  ```bash
  sudo usermod -a -G dialout $USER
  ```
  *(Log out and log back in for changes to take effect.)*

### Installation

1. **Fork** the repository on GitHub: [https://github.com/StrableD/ardublocks](https://github.com/StrableD/ardublocks).
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/ardublocks.git
   cd ardublocks
   ```
3. **Install dependencies**:
   ```bash
   npm install
   ```
   *Note: `npm install` automatically triggers the setup script (`tsx scripts/setup.ts`) to download the appropriate `arduino-cli` binary and generate protobuf client definitions.*

### Running the Project

ArduBlocks supports both **Web** and **Desktop (Electron)** targets:

- **Start Web version** (both frontend Vite server and backend Express/WebSocket service concurrently):
  ```bash
  npm run start:web
  ```
  Access the web interface at `http://localhost:8080` (or `http://localhost:5173`).

- **Start Desktop version (Electron)**:
  ```bash
  npm run start:electron
  ```

- **Start Backend only** (for headless or custom frontend development):
  ```bash
  npm run start:web:backend
  ```

- **Start Frontend only**:
  ```bash
  npm run start:web:frontend
  ```

### Building Targets

- **Build everything**:
  ```bash
  npm run build
  ```
- **Build Web target**:
  ```bash
  npm run build:web
  ```
- **Build Electron target**:
  ```bash
  npm run build:electron
  ```
- **Emit TypeScript declarations**:
  ```bash
  npm run build:types
  ```

### Testing and Linting

Before pushing your changes, ensure that all tests and linting checks pass:

- **Run all tests**:
  ```bash
  npm test
  ```
- **Run unit tests**:
  ```bash
  npm run test:unit
  ```
- **Run CI test suite**:
  ```bash
  npm run test:ci
  ```
- **Check TypeScript types in tests**:
  ```bash
  npm run typecheck:tests
  ```
- **Run linter**:
  ```bash
  npm run lint
  ```
- **Automatically fix lint issues**:
  ```bash
  npm run lint:fix
  ```

---

## Project Architecture

```text
ardublocks/
├── .github/                 # GitHub templates, workflows, community health files
├── docs/                    # User, developer, and API documentation
│   ├── api/                 # Backend and link API documentation
│   ├── developer/           # Guides for extension and device developers
│   └── user/                # User getting started guide, FAQ, troubleshooting
├── scripts/                 # Setup and asset sync scripts
├── src/
│   ├── contracts/           # Shared TypeScript interfaces, types, and schemas
│   ├── devices/             # Device definitions (builtin and first-party)
│   ├── extensions/          # Block and generator extensions (builtin and first-party)
│   ├── features/            # Feature modules (arduino-cli, devices, extensions, link, logging)
│   ├── media/               # Media assets and icons
│   └── platform/            # Platform implementations (backend server, frontend gui)
└── tests/                   # Jest unit and integration tests
```

---

## Development Guidelines

### Coding Standards

- Write clean, readable, and idiomatic TypeScript.
- Follow existing formatting and linting rules enforced by ESLint and Prettier.
- Keep dependencies lean and justified.

### TSDoc Documentation

All public classes, methods, functions, interfaces, and types must include valid **TSDoc** docstrings compatible with `@microsoft/tsdoc`.

Example:
```typescript
/**
 * Compiles Arduino source code for the target board configuration.
 *
 * @param code - The generated C++ source code string.
 * @param board - The target board configuration containing the FQBN.
 * @returns A promise that resolves to the compiled binary build path.
 * @throws {ArduinoCliError} If compilation fails or the board is unsupported.
 */
export async function compileCode(code: string, board: Board): Promise<string> {
    // ...
}
```

### Adding New Features, Devices, or Extensions

- **New Core Features**: Implement within `src/features/<feature-name>`.
- **First-Party Extensions**: Add under `src/extensions/first-party/<extension-id>`. Refer to the [Extension Author Guide](docs/developer/extensions-authoring.md) and [Manifest v1 Specification](docs/developer/extensions/extension-manifest-v1.md).
- **First-Party Devices**: Add under `src/devices/first-party/<vendor>/<family>/<board>/definition.json`. Refer to the [Device Author Guide](docs/developer/devices-authoring.md).
- **Shared Contracts**: Place shared types in `src/contracts/types/`.

### Git Commit & Branch Conventions

- Create a feature branch with a descriptive name:
  ```bash
  git checkout -b feat/custom-math-blocks
  # or
  git checkout -b fix/serial-baudrate-reset
  ```
- Use clear, concise commit messages following the [Conventional Commits](https://www.conventionalcommits.org/) format:
  - `feat: add pulseIn and shiftOut blocks to IO extension`
  - `fix: prevent serial port disconnect on baud rate change`
  - `docs: update troubleshooting guide for Linux dialout group`
  - `test: add unit tests for device catalog loader`

---

## Submitting a Pull Request

1. Push your branch to your GitHub fork:
   ```bash
   git push origin feat/your-feature-name
   ```
2. Open a Pull Request targeting the `main` branch of `StrableD/ardublocks`.
3. Complete the [Pull Request Template](.github/PULL_REQUEST_TEMPLATE.md) with details about your changes and testing performed.
4. Ensure all automated CI checks pass (lint, unit tests, build).
5. Participate constructively in the code review process.

---

## Getting Help

- Join discussions in [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions).
- Check the [Documentation Hub](docs/README.md) for technical references.
- File questions using the [Question Template](.github/ISSUE_TEMPLATE/question.md).
