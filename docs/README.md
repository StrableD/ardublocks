# ArduBlocks Documentation Hub

Welcome to the official documentation for **ArduBlocks**, a visual block-based programming environment for Arduino development built with **Wails v3**, **Go**, **Svelte 5**, and **Blockly**.

---

## 🏛️ System Architecture

ArduBlocks uses a unified Wails v3 Go backend and a modern Svelte 5 frontend:

- **Desktop & Server Unified Target (`apps/ardublocks`)**:
    - Desktop Mode: Spawns native OS webview window with direct Go-to-frontend bindings.
    - Server Mode: Runs via `-tags server` as a standalone HTTP/WebSocket web service.
- **Core Engine (`packages/core`)**:
    - Configures services, asset servers, and HTTP middleware for extension bundling.
    - Provides `core.CreateApp()` to power `apps/ardublocks` and future specialized targets (e.g., mobile or dedicated web entrypoints).
- **Backend Services**:
    - `packages/arduino-cli`: Go service interfacing with `arduino-cli` for sketch compilation, board detection, platform installation, and serial communication.
    - `packages/devices`: Board definitions, pin layouts, and hardware metadata for AVR, ESP32, and ESP8266 devices.
    - `packages/extensions`: Extension lifecycle manager, on-the-fly JavaScript bundling, and block registry.
    - `packages/logging`: High-throughput structured log streaming from frontend UI to backend Go logger.
- **Frontend & Extensions**:
    - `packages/ui`: Svelte 5 UI components, Blockly workspace controller, code generator, and serial monitor.
    - `extensions/`: Modular extensions (builtin blocks and first-party hardware libraries like Servo, Wire, SPI, Stepper).

---

## 📚 Documentation Structure

- **[Contributing Guide](../.github/CONTRIBUTING.md)**: Development setup, coding conventions, testing workflows, and PR checklist.
- **[Security Policy](../.github/SECURITY.md)**: Responsible vulnerability disclosure and supported versions.
- **[Extension Manifest v1 Schema](./developer/extensions/schema.json)**: JSON schema for extension `manifest.json` files.
- **[Wails Service Bindings](./api/README.md)**: Architecture of typed Go services and auto-generated TypeScript clients.

---

## 🚀 Quick Reference Commands

```bash
# Start development (Wails Desktop target with live reload)
task dev:desktop

# Start web server development (live reload on http://localhost:8080)
task dev:web

# Build desktop binary
task build:desktop

# Build headless web server binary
task build:web

# Run full CI test pipeline (check, coverage, race, devices, extensions)
task test:ci

# Run unit and integration tests
task test:unit
task test:integration

# Run domain-specific suites
task test:extensions
task test:devices

# Run backend tests with race detector and coverage
task test:coverage:backend

# Run Biome linter and TypeScript type checking
task check
```
