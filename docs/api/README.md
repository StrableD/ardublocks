# Wails Service Bindings and Backend API

ArduBlocks uses **Wails v3** native service bindings for communication between the Svelte frontend and the Go backend. Wails generates type-safe TypeScript bindings directly from Go service definitions.

---

## Architecture Overview

Backend capabilities are implemented as Go services registered with `application.NewService()` in `packages/core/backend/app.go`:

1. **Service Registration (Go)**:

    ```go
    app := application.New(application.Options{
        Services: []application.Service{
            application.NewService(logging.NewLoggingService()),
            application.NewService(devices.NewDeviceCatalogService()),
            application.NewService(arduino.NewArduinoService()),
            application.NewService(extensionService),
            application.NewService(NewProjectService()),
        },
        // ...
    })
    ```

2. **Auto-Generated TypeScript Bindings**:
   Wails analyzes registered services during `wails3 task dev:desktop` or `wails3 generate bindings` and outputs TypeScript modules into:
   `apps/ardublocks/frontend/bindings/ardublocks/packages/...`

3. **Frontend Invocations**:
   Frontend controllers import the typed bindings directly without manual HTTP or IPC plumbing:

    ```ts
    import * as ArduinoService from '@/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';

    const version = await ArduinoService.GetVersion();
    ```

---

## Core Backend Services

### 1. ArduinoService (`packages/arduino-cli/backend`)

Handles compilation, uploading, board discovery, platform management, and serial communication.

- `Init() error`: Verifies or initializes the local `arduino-cli` binary.
- `GetVersion() (string, error)`: Returns `arduino-cli` version.
- `ListBoards() ([]Board, error)`: Detects attached development boards via serial/USB.
- `ListInstalledDevices() ([]Device, error)`: Lists all board definitions available in installed platforms.
- `InstallPlatform(platform string) error`: Downloads and installs platform toolchains (e.g., `arduino:avr`).
- `CompileCode(code string, board Board) (string, error)`: Compiles C++/Arduino code to binary in a temporary sketch.
- `UploadCode(sketchPath string, board Board, port string) error`: Flashes compiled binary to attached microcontroller.
- `OpenSerial(port string, baudRate int) error`: Opens bidirectional serial monitor.
- `CloseSerial() error`: Closes serial connection.
- `SendSerial(data string) error`: Sends text data over serial port.

### 2. DeviceCatalogService (`packages/devices/backend`)

Serves built-in hardware definitions for AVR, ESP32, and ESP8266 architectures.

- `ListAll() []Device`: Returns all loaded device definitions from `devices/builtin/`.
- `GetDeviceByFqbn(fqbn string) *Device`: Finds board metadata and pinout by FQBN string.

### 3. ExtensionService (`packages/extensions/backend`)

Manages extension discovery and dynamically compiles TypeScript extension bundles on demand.

- `List() []ExtensionCatalogEntry`: Returns discovered extensions from `extensions/builtin/` and `extensions/first-party/`.
- `GetBundle(id string) (string, bool)`: Returns compiled JavaScript bundle for an extension.
- `Reload() error`: Re-indexes extensions directory.

### 4. LoggingService (`packages/logging/backend`)

Streams structured application events from the frontend to the backend logger.

- `Log(entry LogEntry) error`: Writes frontend log entry (with level, timestamp, correlation metadata) to backend log outputs.

### 5. ProjectService (`packages/core/backend`)

Handles saving, loading, and validating `.ab` project files.

- `SaveProject(content string) (*ProjectSaveResult, error)`: Prompts for a save location (in desktop mode) and writes a validated `.ab` project file.
- `SaveProjectToPath(targetPath string, content string) (*ProjectSaveResult, error)`: Saves project content directly to a validated `.ab` path.
- `LoadProject() (*ProjectLoadResult, error)`: Prompts for a `.ab` file and returns its validated contents.
- `LoadProjectFromPath(chosen string) (*ProjectLoadResult, error)`: Loads and validates a `.ab` file from a given path.
- `GetDocumentsDirectory() (string, error)`: Returns the user's Documents (or home) directory.
- `WriteProjectFile(targetPath string, content string) error`: Writes validated project content to disk.
- `ReadProjectFile(path string) (string, error)`: Reads and validates a `.ab` project file.

---

## Server Mode (Headless / Web Deployment)

ArduBlocks can be built and deployed as a headless web application via Wails v3 Server Build mode (`-tags server`).

### Building and Running

```bash
# Build the standalone server binary
wails3 task build:web
# Binary output: apps/ardublocks/bin/ardublocks-server

# Run the server in development mode
wails3 task dev:web
```

### Host, Port, and Security Configuration

The server binds using `application.ServerOptions` configured in `packages/core/backend/app.go`:

- **Default Host**: `127.0.0.1` (localhost-only by default; set `HOST=0.0.0.0` explicitly for container/LAN exposure)
- **Default Port**: `8080`
- **Authentication**: Server mode requires a token (`ARDUBLOCKS_SERVER_TOKEN`, or a random token generated and logged at startup).
- **TLS / HTTPS**: The server listens over plain HTTP. When exposing the server beyond `localhost`, place it behind a TLS-terminating reverse proxy (such as Caddy or Nginx) to protect auth tokens and satisfy browser Secure Context requirements for WebSerial.

Override with environment variables:

| Environment Variable        | Fallback Variable   | Default     | Description                                               |
| --------------------------- | ------------------- | ----------- | --------------------------------------------------------- |
| `HOST`                      | `WAILS_SERVER_HOST` | `127.0.0.1` | IP interface / hostname to bind                           |
| `PORT`                      | `WAILS_SERVER_PORT` | `8080`      | TCP port to listen on                                     |
| `ARDUBLOCKS_SERVER_TOKEN`   | —                   | random      | Bearer/query/cookie token for server mode                 |
| `ARDUBLOCKS_ALLOWED_ORIGIN` | —                   | —           | Optional extra CORS origin for `/extensions/:id/index.js` |

```bash
# Example: bind to localhost only on custom port 3000
PORT=3000 HOST=127.0.0.1 ./apps/ardublocks/bin/ardublocks-server
```

### Runtime Behavior and Endpoints

1. **Startup Banner**: Prints structured log `Ardublocks web server listening host=... port=...`.
2. **Headless Execution**: Bypasses OS window and desktop menu creation, allowing execution on headless servers and minimal Docker containers without X11 or Wayland display servers.
3. **Asset Serving**: Serves the embedded Svelte 5 single-page application at `/`.
4. **Extension Middleware**: Serves compiled extension JavaScript bundles on demand at `/extensions/:id/index.js`.
5. **RPC and Events**: Exposes backend services and event streaming to web browser clients via Wails v3 HTTP/WebSocket protocol.
