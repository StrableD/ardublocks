# Wails Service Bindings & Backend API

ArduBlocks uses **Wails v3** native service bindings for communication between the Svelte frontend and the Go backend. Unlike the deprecated Link/Electron IPC layer, Wails generates type-safe TypeScript bindings directly from Go service definitions.

---

## 🏛️ Architecture Overview

Backend capabilities are implemented as Go services registered with `application.NewService()` in `packages/core/backend/app.go`:

1. **Service Registration (Go)**:
   ```go
   app := application.New(application.Options{
       Services: []application.Service{
           application.NewService(logging.NewLoggingService()),
           application.NewService(devices.NewDeviceCatalogService()),
           application.NewService(arduino.NewArduinoService()),
           application.NewService(extensionService),
       },
       // ...
   })
   ```
2. **Auto-Generated TypeScript Bindings**:
   Wails analyzes registered services during `task dev:desktop` or `wails3 generate` and outputs TypeScript modules into:
   `apps/ardublocks/frontend/bindings/ardublocks/packages/...`
3. **Frontend Invocations**:
   Frontend controllers import the typed bindings directly without manual HTTP or IPC plumbing:
   ```ts
   import * as ArduinoService from '@/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';

   const version = await ArduinoService.GetVersion();
   ```

---

## 🔌 Core Backend Services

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

---

> [!NOTE]
> The previous `features/link` and `packages/link` REST/IPC layer is deprecated and replaced by these native Wails v3 service bindings.
