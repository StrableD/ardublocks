# Ardublocks Codebase Structure

This document provides a comprehensive map of the Ardublocks directory structure, architectural layers, module responsibilities, and data flows.

---

## 1. High-Level Repository Layout

```
ardublocks/main/
├── .github/                   # CI/CD workflows, issue/PR templates, and community guidelines
├── docs/                      # Documentation
│   ├── api/                   # API reference, link protocols, and endpoint documentation
│   ├── developer/             # Guides for core developers, extension authors, and device authors
│   └── user/                  # End-user tutorials, getting started, and troubleshooting
├── scripts/                   # Build and setup automation scripts
│   ├── fetch-cli.cts          # Downloads platform-specific arduino-cli binary into dist/bin
│   ├── fetch-protos.cts       # Fetches and builds Arduino CLI gRPC protobuf definitions
│   ├── setup.ts               # Postinstall setup orchestrator
│   └── sync-frontend-assets.ts# Synchronizes static assets to the frontend GUI
├── src/                       # Core application source code
│   ├── contracts/             # Shared data schemas, TypeScript interfaces, and type declarations
│   ├── devices/               # Built-in and first-party board and pin definitions
│   ├── extensions/            # Built-in and first-party Blockly block extensions
│   ├── features/              # Domain-specific backend, frontend, and link modules
│   └── platform/              # Platform execution targets (Desktop Electron, Web Backend, Svelte GUI)
├── tests/                     # Jest unit and integration test suites
├── TODO.md                    # Project development roadmap and task tracking
└── package.json               # Root package configuration, build scripts, and dependencies
```

---

## 2. Detailed `src/` Directory Architecture

```
src/
├── contracts/                 # Contract definitions shared across frontend, backend, and plugins
│   └── types/
│       ├── ArduinoService.d.ts# gRPC client type definitions for arduino-cli
│       ├── Devices.ts         # Device, DevicePin, PinType, and VendorInfo domain models
│       ├── css-modules.d.ts   # Style declarations
│       └── electron.d.ts      # Window Electron bridge declarations (window.electronLink)
│
├── devices/                   # Device definitions (<vendor>/<family>/<board>/definition.json)
│   ├── builtin/               # Shipped default boards (e.g. arduino:avr:uno, arduino:avr:nano)
│   │   └── arduino/avr/
│   │       ├── nano/definition.json
│   │       └── uno/definition.json
│   └── first-party/           # Additional official device configurations
│
├── extensions/                # Block extensions and language generators
│   ├── builtin/               # Core Blockly categories (events, lists, logic, loops, math, procedures, text, variables)
│   └── first-party/           # First-party hardware/library packs (io, time)
│       ├── io/                # Digital/analog pin read/write blocks and Arduino C++ generators
│       └── time/              # Delay, millis, micros blocks and Arduino C++ generators
│
├── features/                  # Domain-specific subsystems
│   ├── arduino-cli/           # Arduino CLI daemon lifecycle, gRPC client, compilation, flashing, and serial
│   │   ├── api.ts             # ArduinoApi route definitions (prefix: 'arduino')
│   │   ├── types.ts           # CompileRequest, UploadRequest, SerialRequest/Response types
│   │   ├── backend/           # ArduinoDaemonManager, CliArduinoGrpcClient, ArduinoServer
│   │   └── frontend/          # ArduinoClient, ArduinoRuntime, WebClient
│   ├── devices/               # Device catalog discovery and board queries
│   │   ├── api.ts             # DeviceApi route definitions (prefix: 'device')
│   │   ├── backend/           # DeviceCatalogService, DeviceServer
│   │   └── frontend/          # DeviceClient, DeviceRegistry, DeviceRuntime
│   ├── extensions/            # Extension discovery, validator, sandbox bundler, and registration
│   │   ├── api.ts             # ExtensionApi route definitions (prefix: 'extension')
│   │   ├── errors.ts          # ExtensionErrorCodes enum
│   │   ├── manifest.ts        # ExtensionManifest v1 TypeScript models
│   │   ├── sdk.ts             # Extension authoring SDK (defineExtension, defineBlocks)
│   │   ├── backend/           # discovery, screening, loader, orchestrator, registry, ExtensionServer
│   │   ├── frontend/          # ExtensionClient, ExtensionRuntime, register
│   │   └── generators/        # Arduino base code generator and precedence definitions
│   ├── link/                  # Unified transport-agnostic RPC layer (Desktop IPC vs Web HTTP/WS)
│   │   ├── index.ts           # Transport helper utilities and API URL resolution
│   │   ├── types.ts           # ApiMap, ApiRoute, Method, ErrorInfo contracts
│   │   ├── backend/           # Server base class, HttpServer, IpcServer, ServerFactory
│   │   └── frontend/          # Client base class, HttpClient, IpcClient, WsClient, ClientFactory
│   └── logging/               # Centralized logging subsystem
│       ├── api.ts             # LoggingApi route definitions (prefix: 'logging')
│       ├── backend/           # Winston logger with file and console transports
│       └── frontend/          # Frontend log streamer forwarding to backend
│
└── platform/                  # Execution target environments
    ├── backend/               # Backend entry points
    │   ├── main.ts            # Electron main process entry point and window manager
    │   ├── preload.ts         # Secure Electron preload bridge exposing electronLink
    │   ├── context.ts         # Preload context types
    │   └── server-standalone.ts # Standalone Express backend server for web target
    └── frontend/gui/          # Svelte 5 / SvelteKit / Vite visual editor application
        ├── src/
        │   ├── lib/
        │   │   ├── components/# Svelte components (BlocklyWorkspace, CodeEditor, DeviceSelect, SerialConsole)
        │   │   └── paraglide/ # Internationalization (i18n) runtime
        │   └── routes/        # Main application page layout and viewports
        ├── messages/          # Translation dictionaries (de.json, en.json)
        └── vite.config.ts     # Vite frontend bundler configuration
```

---

## 3. Core Architectural Principles

```mermaid
graph TD
    UI[Svelte Frontend GUI] --> LinkClient[Link Client Layer]
    LinkClient -- Electron IPC --> IpcServer[Link IPC Server]
    LinkClient -- HTTP/REST & WS --> HttpServer[Link HTTP Server]
    
    IpcServer --> Features[Domain Features]
    HttpServer --> Features
    
    subgraph Features[Domain Features Layer]
        ArduinoCli[Arduino-CLI Feature]
        Devices[Device Catalog]
        Extensions[Extension Runtime]
        Logging[Winston Logging]
    end
    
    ArduinoCli --> Daemon[arduino-cli gRPC Daemon]
    Devices --> DevFiles[definition.json Files]
    Extensions --> ExtFiles[manifest.json & Bundles]
```

### 1. Transport-Agnostic Link Layer
All frontend and backend communications are defined once as declarative TypeScript `ApiMap` contracts. The application dynamically routes calls over **Electron IPC** when running as a desktop app, or over **Express HTTP/REST + WebSockets** when running as a web app.

### 2. Feature Encapsulation
Each domain feature (`arduino-cli`, `devices`, `extensions`, `link`, `logging`) contains its own:
- Route declarations (`api.ts`).
- Server implementation (`backend/`).
- Client implementation (`frontend/`).
- Data models and type definitions (`types.ts`).

### 3. Multi-Root Content Discovery
Devices and extensions are discovered from three hierarchical root locations:
1. **Builtin**: Core features packaged directly with the distribution.
2. **First-Party**: Official extensions and board definitions maintained by the project.
3. **Third-Party**: User-installed community extensions and definitions located in `~/.ardublocks/`.

### 4. Fail-Closed Validation
Device `definition.json` and extension `manifest.json` files are strictly validated against JSON Schemas before being admitted into memory. Invalid packages are skipped and logged without destabilizing the running editor.
