# Contributing to Ardublocks

Thank you for contributing to Ardublocks! This guide explains the development setup, project conventions, coding standards, and pull request workflow.

---

## 1. Development Setup

### Prerequisites
- **Node.js**: >= 20.x
- **npm**: >= 10.x
- **Git**

### Installation

```bash
# Clone repository
git clone https://github.com/StrableD/ardublocks.git
cd ardublocks/main

# Install dependencies (automatically runs setup script to fetch arduino-cli & protos)
npm install
```

---

## 2. Common Development Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run start:electron` | Starts the Svelte frontend Vite dev server and launches the Electron desktop container. |
| `npm run start:web` | Starts both the web frontend Vite dev server (`:8080`) and the standalone backend server concurrently. |
| `npm run start:web:backend` | Builds and starts the standalone Express backend server only. |
| `npm run build` | Builds both the web bundle and Electron desktop distribution. |
| `npm run build:types` | Runs TypeScript declaration emit verification (`tsc -p tsconfig.build.json`). |
| `npm run lint` | Runs ESLint across all TypeScript and Svelte files in `src/`. |
| `npm run lint:fix` | Automatically fixes autofixable ESLint and Prettier formatting issues. |
| `npm test` | Runs the Jest test suite (unit and integration tests). |
| `npm run typecheck:tests` | Verifies TypeScript types across the test suite. |

---

## 3. Architectural Rules and Directory Conventions

1. **Feature Modularity**:
   - All core capabilities must reside in `src/features/<feature-name>/`.
   - Feature directories should separate `backend/`, `frontend/`, `api.ts`, and `types.ts`.
2. **First-Party Extensions**:
   - Add new first-party block extensions to `src/extensions/first-party/<extension-id>/`.
   - Follow the [Extension Authoring Guide](./extensions-authoring.md).
3. **First-Party Devices**:
   - Add new device and board definitions to `src/devices/builtin/` or `src/devices/first-party/`.
   - Follow the [Device Authoring Guide](./devices-authoring.md).
4. **Transport Independence**:
   - Never couple frontend logic directly to Electron IPC or Express HTTP APIs. Always consume backend services through the `features/link` abstraction (`Client` / `ApiMap`).
5. **TSDoc Documentation Standard**:
   - Every public interface, type, class, method, and function must have complete TSDoc documentation compatible with `@microsoft/tsdoc`.
   - Document parameter types, return values, exceptions thrown, and edge-case behavior.
6. **No Business Logic Alteration**:
   - Preserve existing algorithmic behavior and API contracts when refactoring or documenting.

---

## 4. Pull Request Checklist

Before submitting a PR:
- [ ] Code compiles without errors (`npm run build:types`).
- [ ] Linting checks pass cleanly (`npm run lint`).
- [ ] Unit and integration tests pass (`npm test`).
- [ ] All new functions, types, and classes have comprehensive TSDoc comments.
- [ ] Associated developer documentation in `docs/developer/` and `docs/api/` is updated.
- [ ] Commits are structured logically with clear commit messages.
