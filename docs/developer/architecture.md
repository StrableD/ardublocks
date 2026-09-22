# Ardublocks Architecture Guide

This document provides an in-depth explanation of the Ardublocks system architecture, design patterns, subsystem boundaries, and inter-process communication protocols.

---

## 1. System Overview

Ardublocks is an extensible, block-based visual programming environment and IDE designed for Arduino microcontrollers. The architecture satisfies three primary requirements:
1. **Dual Runtime Support**: Runs as a standalone native desktop application (Electron) or as a client-server web application (Browser + Express backend).
2. **Pluggable Architecture**: Supports dynamic loading of third-party block extensions, code generators, and board definitions without modifying core codebase files.
3. **Robust Toolchain Integration**: Communicates directly with the official `arduino-cli` daemon via gRPC for board detection, compilation, and flashing.

---

## 2. Architectural Layers & Runtime Models

```mermaid
graph TB
    subgraph Frontend["Frontend Client (Svelte / Blockly / Monaco)"]
        UI[UI Components & Layout]
        Blockly[Blockly Workspace Engine]
        CodeEditor[CodeMirror C++ Preview]
        ExtRuntime[Extension Runtime]
        LinkClient[Link Client Transport]
    end

    subgraph TransportLayer["Link Abstraction Layer"]
        LinkClient -. "Desktop Mode (IPC)" .-> IpcBridge[Electron Preload ContextBridge]
        LinkClient -. "Web Mode (HTTP/WS)" .-> HttpBridge[Express REST API / WebSocket]
    end

    subgraph Backend["Backend Core Services"]
        IpcBridge --> LinkServer[Link Server Dispatcher]
        HttpBridge --> LinkServer
        
        LinkServer --> DevCatalog[Device Catalog Service]
        LinkServer --> ExtCatalog[Extension Catalog & Bundler]
        LinkServer --> CliService[Arduino CLI Service]
        LinkServer --> LogService[Winston Logging Subsystem]
    end

    subgraph NativeHardware["External / Hardware Layer"]
        CliService --> Daemon[arduino-cli gRPC Daemon]
        Daemon --> Hardware[Physical Arduino Boards / USB Serial]
        ExtCatalog --> FileSystem[Filesystem: Extensions & Devices]
    end
```

### Desktop Runtime (Electron)
- **Main Process**: Initializes native window management (`src/platform/backend/main.ts`), launches the `arduino-cli` daemon, and starts the `IpcServer`.
- **Preload Script**: Uses `contextBridge.exposeInMainWorld('electronLink', ...)` to expose a secure, sanitized IPC communication channel (`src/platform/backend/preload.ts`). Node.js integration in the renderer is disabled for security.
- **Renderer Process**: Runs the Svelte frontend GUI, communicating via `IpcClient`.

### Web Runtime (Browser + Standalone Backend)
- **Backend Server**: Standalone Node.js Express process (`src/platform/backend/server-standalone.ts`) that runs `HttpServer` and `WsServer`.
- **Browser Client**: Runs the Svelte frontend application in standard web browsers, connecting via `HttpClient` (fetch) and `WsClient` (WebSocket).
- **Serial & Hardware Access**: Uses the WebSerial and WebUSB browser APIs for direct hardware communication or routes commands through the backend server.

---

## 3. The Link Communication Protocol

The `features/link` module provides a transport-agnostic remote procedure call (RPC) layer that unifies Electron IPC and Web HTTP/WebSocket communication.

### Contract Definition (`ApiMap`)

Every subsystem defines its API declaratively:

```ts
export const ArduinoApi = {
    prefix: 'arduino',
    routes: {
        compileCode: { method: Method.POST } as ApiRoute<CompileRequest, CompileResponse>,
        uploadCode: { method: Method.POST } as ApiRoute<UploadRequest, UploadResponse>,
        listBoards: { method: Method.GET } as ApiRoute<void, BoardInfo[]>
    }
} satisfies ApiMap;
```

### Server Dispatch & Routing

- In **Desktop Mode**, routes are bound to IPC channels: `api:<prefix>:<route_name>` (e.g., `api:arduino:compileCode`).
- In **Web Mode**, routes are bound to REST endpoints: `/api/<prefix>/<route_name>` (e.g., `/api/arduino/compileCode`).
- Real-time event channels (e.g., streaming serial monitor output) are broadcast over WebSockets in web mode and IPC event channels in desktop mode.

---

## 4. Domain Subsystems

### 4.1 Arduino CLI Integration (`src/features/arduino-cli`)
- **Process Supervisor** (`ArduinoDaemonManager`): Spawns, monitors, and terminates the `arduino-cli daemon` background process.
- **gRPC Client** (`CliArduinoGrpcClient`): Connects to the daemon's gRPC port to execute compilation, board detection, core platform installation, and library upgrades.
- **Serial Controller**: Manages bidirectional serial communication over USB COM ports or WebSerial streams.

```mermaid
sequenceDiagram
    participant UI as Svelte GUI
    participant Client as ArduinoClient
    participant Server as ArduinoServer
    participant Daemon as arduino-cli Daemon
    participant Board as Microcontroller

    UI->>Client: Click "Compile & Upload"
    Client->>Server: POST /api/arduino/compileCode (sketch)
    Server->>Daemon: gRPC Compile(sketch, fqbn)
    Daemon-->>Server: Build artifact path (.hex/.bin)
    Server-->>Client: compileCode response (success)
    Client->>Server: POST /api/arduino/uploadCode (buildPath, port)
    Server->>Daemon: gRPC Upload(buildPath, fqbn, port)
    Daemon->>Board: Flash firmware via USB
    Daemon-->>Server: Upload complete
    Server-->>Client: uploadCode response (success)
    UI->>UI: Show Upload Success Notification
```

### 4.2 Device Management (`src/features/devices`)
- **Multi-Root Catalog** (`DeviceCatalogService`): Scans `src/devices/builtin/`, `src/devices/first-party/`, and `~/.ardublocks/devices/`.
- **Validation**: Enforces strict conformance with [Device Schema](devices/schema.json). Mismatches between FQBN and directory path (`<vendor>/<family>/<board>`) cause rejection.
- **Hardware Abstraction**: Exposes pin definitions, supported I/O types (`digital`, `analog`, `pwm`), and USB vendor/product IDs for automatic port matching.

### 4.3 Extension Subsystem (`src/features/extensions`)
- **Discovery**: Discovers extensions from built-in, first-party, and third-party directories.
- **Management**: Supports dynamic installation and uninstallation of third-party extensions via local paths, ZIP archives, or Git repositories.
- **Screening & Validation**: Validates `manifest.json` against [Manifest v1 Schema](extensions/schema.json) and inspects code exports.
- **Bundling** (`loader.ts`): Uses `esbuild` to compile TypeScript/JavaScript extensions into isolated bundles suitable for browser and desktop execution.
- **Lifecycle Engine** (`orchestrator.ts`): Manages the state machine (`NOT_LOADED` -> `LOADING` -> `LOADED` -> `ACTIVATING` -> `ACTIVATED`).
- **Block & Generator Registration**: Dynamically registers Blockly blocks, toolbox categories, and `forBlock` code generators into the active workspace.

### 4.4 Centralized Logging (`src/features/logging`)
- **Backend**: Multi-transport Winston logger writing to `logs/combined.log` and `logs/error.log` with console formatting.
- **Frontend Bridge**: Intercepts client-side diagnostic messages and streams them to the backend via `LoggingApi`.

---

## 5. Frontend Architecture (`src/platform/frontend/gui`)

The frontend is built using **Svelte 5**, **SvelteKit**, and **Vite**:
- **`BlocklyWorkspace.svelte`**: Wraps the Blockly SVG workspace, maintaining real-time workspace state and block event listeners.
- **`CodeEditor.svelte`**: CodeMirror C++ editor showing real-time code generation preview alongside the visual block workspace.
- **`DeviceSelect.svelte` & `PortSelect.svelte`**: Reactive controls for selecting connected boards and serial ports.
- **`SerialConsole.svelte`**: Terminal component for streaming serial data and sending line-buffered input.
- **Localization (i18n)**: Integrated with `@inlang/paraglide-js` for multilingual support (English, German, and community translations).
