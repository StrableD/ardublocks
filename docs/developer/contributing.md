# Developer Contributing Guide

Welcome to the ArduBlocks Developer Guide. This document explains the codebase architecture, development workflow, testing strategies, coding conventions, and pull request procedures.

---

## 🛠️ Environment Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/StrableD/ardublocks.git
   cd ardublocks
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
   *(The `postinstall` script runs `tsx scripts/setup.ts`, which downloads the appropriate platform `arduino-cli` binary into `dist/bin/` and compiles Protobuf TypeScript bindings).*

3. **Verify initial build**:
   ```bash
   npm run build
   ```

---

## 🏃 Running the Application

ArduBlocks supports two development targets:

- **Web Target** (Frontend Vite server + Backend Express server):
  ```bash
  npm run start:web
  ```
  Opens frontend on `http://localhost:8080` (or `http://localhost:5173`) and links to the backend compiler service.

- **Desktop Target** (Electron Shell + Frontend Vite server):
  ```bash
  npm run start:electron
  ```
  Launches the Electron native wrapper with bundled CLI integration.

- **Headless Backend**:
  ```bash
  npm run start:web:backend
  ```

---

## 🧪 Testing, Linting, and Type Checking

Ensure all checks pass before opening a pull request:

```bash
# Run ESLint across TypeScript source files
npm run lint

# Automatically fix linting issues
npm run lint:fix

# Run test suite with Jest
npm test

# Run unit tests only
npm run test:unit

# Run full CI test suite
npm run test:ci

# Type check test files
npm run typecheck:tests

# Emit declaration files to verify TypeScript types
npm run build:types
```

---

## 📐 Codebase Architecture

```text
src/
├── contracts/               # Shared TypeScript types, interfaces, and schemas
│   └── types/               # Devices, Extensions, Link, and Platform contracts
├── devices/                 # Board and hardware definition files
│   ├── builtin/             # Shipped default boards (e.g. Arduino Uno, Nano)
│   └── first-party/         # First-party device packages
├── extensions/              # Block and language code generator extensions
│   ├── builtin/             # Core Blockly categories (events, logic, loops, math, etc.)
│   └── first-party/         # First-party hardware/library extensions (io, time, etc.)
├── features/                # Domain-specific backend & link modules
│   ├── arduino-cli/         # Arduino CLI daemon process management and gRPC clients
│   ├── devices/             # Device catalog discovery and query service
│   ├── extensions/          # Extension discovery, validator, and JS packager
│   ├── link/                # RPC client/server transport abstraction (HTTP / Electron IPC)
│   └── logging/             # Winston centralized logging backend
├── media/                   # Static icons, diagrams, and SVGs
└── platform/                # Runtime platform entry points
    ├── backend/             # Express & WebSocket standalone server
    └── frontend/gui/        # Svelte / Monaco visual block editor frontend
```

---

## 📋 Architectural Rules & Conventions

1. **Feature Encapsulation**: New core backend or frontend subsystems must live in `src/features/<feature-name>`.
2. **First-Party Extensions**: Add new block packs to `src/extensions/first-party/<extension-id>`. Refer to the [Extension Author Guide](./extensions-authoring.md) and [Manifest v1](./extensions/extension-manifest-v1.md).
3. **First-Party Devices**: Add board configurations to `src/devices/first-party/<vendor>/<family>/<board>/definition.json`. Refer to the [Device Author Guide](./devices-authoring.md).
4. **TSDoc Documentation**: All exported classes, methods, functions, interfaces, and type aliases must include valid **TSDoc** docstrings compatible with `@microsoft/tsdoc`. Do not modify business logic when adding docstrings.
5. **Transport Independence**: Avoid coupling feature logic directly to Express or Electron APIs. Always implement features through the `ApiMap` / `Link` abstraction.
6. **No Non-Null Assertions**: Avoid `!` where possible; prefer explicit null-checking or type guards.

---

## 🔄 Pull Request Checklist

Before submitting your pull request, verify:
- [ ] `npm run lint` passes with zero errors.
- [ ] `npm run test:ci` passes all unit and integration tests.
- [ ] `npm run build:types` completes without errors.
- [ ] New functionality is covered by unit or integration tests.
- [ ] All public APIs and methods are documented with TSDoc comments.
- [ ] Relevant documentation in `docs/` is updated.
- [ ] Pull request description is filled out using the [Pull Request Template](../../.github/PULL_REQUEST_TEMPLATE.md).
