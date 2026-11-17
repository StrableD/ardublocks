# Ardublocks Architecture Guide

This document provides an in-depth explanation of the Ardublocks system architecture, design patterns, subsystem boundaries, and inter-process communication protocols.

---

## 1. System Overview

Ardublocks is an extensible, block-based visual programming environment and IDE designed for Arduino microcontrollers. The architecture satisfies three primary requirements:
1. **Dual Runtime Support (Desktop & Web)**: Built with **Wails v3** and **Go 1.26**, the application runs as a native desktop application with a native webview window or as a headless standalone web server (`-tags server`).
2. **Pluggable Architecture**: Supports dynamic loading of third-party block extensions, code generators, and board definitions without modifying core codebase files.
3. **In-Process Toolchain Integration**: Directly interfaces with the official Arduino Core library via `github.com/arduino/arduino-cli` commands in-process for low-latency sketch compilation, board detection, and flashing without requiring external binary CLI processes.

---

## 2. Architectural Layers & Runtime Models

```mermaid
graph TB
    subgraph Frontend["Frontend Client (Svelte 5 / Blockly / Bits UI)"]
        UI[UI Components & Layout]
        Blockly[Blockly Workspace Engine]
        CodeEditor[CodeMirror C++ Preview]
        ExtClient[Extension Controller]
        WailsRuntime["@wailsio/runtime Client"]
    end

    subgraph WailsBridge["Wails v3 Binding & IPC Layer"]
        WailsRuntime -. "Desktop (Native Webview IPC)" .-> GoServices[Go Application Services]
        WailsRuntime -. "Web Server Mode (HTTP / WebSocket)" .-> GoServices
    end

    subgraph Backend["Go Backend Core Services (packages/*/backend)"]
        GoServices --> AppCore[Core App Engine & Middleware]
        GoServices --> DevCatalog[Device Catalog Service]
        GoServices --> ExtService[Extension Service & ESBuild Bundler]
        GoServices --> ArduinoService[Arduino Service]
        GoServices --> LogService[Logging Service - slog]
    end

    subgraph ArduinoCLI["In-Process Arduino Core Toolchain"]
        ArduinoService --> CoreServer["arduino-cli In-Process CoreServer"]
        CoreServer --> Hardware[Physical Boards & Serial Ports]
    end

    subgraph FileSystem["Storage & Assets"]
        ExtService --> ExtFS[Extensions: Built-in, First-Party, User]
        DevCatalog --> DevFS[Devices: Built-in, First-Party, User]
        AppCore --> ProjectFS[Project .ab Files]
    end
```

### Desktop Target
- **Runtime**: Native Wails v3 application.
- **Window Management**: Uses platform webview (WebKitGTK on Linux, WebView2 on Windows, WKWebView on macOS).
- **Communication**: Direct, high-speed binary IPC between the Svelte 5 frontend and Go backend services via `@wailsio/runtime`.

### Web Server Target (`-tags server`)
- **Runtime**: Compiled Go HTTP web server serving the compiled SvelteKit assets.
- **Communication**: Standard REST endpoints and WebSockets for serial monitor streaming.
- **Serial & Hardware Access**: Supports browser WebSerial/WebUSB APIs or communicates through backend serial bindings.

---

## 3. Tri-Domain Architecture

Ardublocks is strictly partitioned into three independent domains:

### 3.1 Core Application (`packages/*`, `apps/ardublocks`)
- **`packages/core/backend`**: Application bootstrapping (`CreateAppWithContext`), asset serving middleware (`AssetMiddleware`), and project persistence (`SaveProjectToPath`, `LoadProjectFromPath`).
- **`packages/arduino-cli/backend`**: In-process gRPC `commands.NewArduinoCoreServer()`, compiler pipeline, uploader, library manager, platform manager, and serial monitor.
- **`packages/devices/backend`**: Hardware catalog loader, FQBN validation, and pin definition resolver.
- **`packages/extensions/backend`**: Extension catalog, JS/TS ESBuild bundler, Goja runtime validator, and bundle server.
- **`packages/logging/backend`**: Structured Go logger (`log/slog`) with client diagnostic bridge.
- **`packages/ui`**: Svelte 5 frontend components with runes, Blockly workspace bindings, Paraglide i18n, and Mode Watcher.

### 3.2 Extensions Domain (`extensions/*`)
- Modular block packs (Built-in standard blocks and first-party hardware libraries like Servo, Wire, SPI, Stepper, WiFi).
- Packaged with `manifest.json` conforming to Manifest v1 specification.
- Evaluated and bundled on-the-fly via ESBuild into ESM browser modules.
- Maintained and tested in isolation (`task test:extensions`).

### 3.3 Devices Domain (`devices/*`)
- Board definitions for AVR (Uno, Nano, Mega, Leonardo) and ESP (ESP32, ESP8266 NodeMCU).
- Strict schema validation (`definition.json`) specifying pin types (`digital`, `analog`, `pwm`), capabilities, and USB VID/PID identifiers.
- Maintained and tested in isolation (`task test:devices`).

---

## 4. Subsystems Detail

### 4.1 Arduino In-Process Core Integration
- **Direct Library Integration**: Uses `github.com/arduino/arduino-cli/commands` directly without child processes.
- **Compilation**: Generates temporary `.ino` sketches in isolated directories, invokes `srv.Compile()`, and tracks build outputs.
- **Serial Streaming**: Background goroutine streams incoming serial chunks via Wails event emitter `app.Event.Emit("serial:data", ...)`.
- **Auto-Close on Upload**: Active serial connections are safely closed before firmware flashing to avoid port resource contention.

### 4.2 Extension Bundling & Serving
- **AssetMiddleware**: Intercepts `/extensions/:id/index.js` requests and returns on-the-fly generated ESM bundles with appropriate CORS headers.
- **Goja Sandbox Validation**: Validates extension bundle syntax in Goja JS engine before registering into catalog.
- **Zip-Slip Protection**: Safe decompression of user-uploaded ZIP archives rejecting path traversal attempts.

### 4.3 Device Catalog Service
- Multi-root discovery: scans built-in assets, environment roots (`ARDUBLOCKS_DEVICES_DIR`, `APPDIR`, `OWD`), and embedded Go assets (`embed.FS`).
- Path-to-FQBN parity check: verifies that `<vendor>/<arch>/<board>/definition.json` strictly matches `fqbn: "<vendor>:<arch>:<board>"`.

---

## 5. Testing & Quality Standards

- **Virtual In-Memory Fakes**: Frontend and integration tests use `VirtualArduinoCLI`, `VirtualExtensionServer`, and `VirtualDeviceCatalog`.
- **Race Detection**: All Go test suites are executed with `go test -race` in atomic mode.
- **Coverage Ratchet**: Statement coverage must meet or exceed ≥85% overall and ≥80% per package.
- **Linting & Types**: Biome linter and strict TypeScript compilation (`task check`).
