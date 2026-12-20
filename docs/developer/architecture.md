# Architecture Guide

ArduBlocks combines a unified **Wails v3** Go backend with a **Svelte 5** + **Blockly** frontend, organized into a clean tri-domain monorepo.

---

## 1. Unified Wails v3 Targets (Desktop & Server)

Both desktop and web server binaries share the exact same entrypoint (`apps/ardublocks/main.go`) and application factory (`core.CreateApp()` in `packages/core/backend/app.go`):

- **Desktop Mode (`mode_desktop.go`, default build)**:
  - Creates a native OS WebView window and application menus.
  - Serves embedded frontend assets directly in-process via Wails v3 bindings.
  - Hardware discovery, compilation, flashing, and serial I/O run natively through `ArduinoService`.
- **Server Mode (`mode_server.go`, `-tags server`)**:
  - Skips OS window/menu creation for headless execution.
  - Exposes the same embedded Svelte UI and Wails HTTP/WebSocket RPC endpoints over `net/http`.
  - Wraps asset and RPC handlers with `ServerAuthMiddleware` (token authentication) and `AssetMiddleware` (on-demand extension bundles).
  - Sketch compilation runs on the server host via `arduino-cli`; browser-side hardware access uses Web APIs (`WebClient.ts`).

---

## 2. Tri-Domain Monorepo Structure

1. **Core Application (`apps/ardublocks`, `packages/*`)**:
   - `packages/core`: Wails application setup, `ServerAuthMiddleware`, `AssetMiddleware`, and `ProjectService` (`.ab` save/load).
   - `packages/arduino-cli`: Go wrapper around `arduino-cli` (`ArduinoService`) + frontend runtime/WebSerial client (`ArduinoClient.ts`, `WebClient.ts`).
   - `packages/devices`: Device catalog loader (`DeviceCatalogService`) and embedded device assets.
   - `packages/extensions`: Extension registry, validation, and esbuild bundling (`ExtensionService`).
   - `packages/logging`: Structured log streaming from frontend to backend (`LoggingService`).
   - `packages/ui`: SvelteKit / Svelte 5 frontend UI, CodeMirror editor, Paraglide i18n, and Blockly controllers.
2. **Extensions Domain (`extensions/builtin`, `extensions/first-party`)**:
   - Modular block packs validated against `docs/developer/extensions/schema.json` and tested independently via `wails3 task test:extensions`.
3. **Devices Domain (`devices/builtin`)**:
   - Microcontroller JSON definitions validated against `docs/developer/devices/schema.json` and tested via `wails3 task test:devices`.

---

## 3. Frontend Controller Architecture (`packages/ui`)

The Svelte UI delegates state and lifecycle coordination to a facade (`BlockGui` in `packages/ui/src/lib/controller/BlockGui.ts`):

- `WorkspaceController`: Manages Blockly workspace attachment, theme, and serialization.
- `CodeController`: Runs Arduino C++ code generation on workspace changes.
- `ExtensionController`: Loads, activates, and deactivates extensions and installs required Arduino libraries.
- `DeviceController`: Matches detected hardware against `DeviceCatalogService` definitions.
- `ArduinoController`: Coordinates compile, upload, and serial operations across desktop and web clients.
- `EventBus`: Decouples workspace, extension, and UI lifecycle events.
