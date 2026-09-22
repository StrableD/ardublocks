# API Endpoints Reference

This document lists all available Link API routes, their HTTP methods, route identifiers, request payloads, response signatures, and functional descriptions.

---

## 1. Arduino API (`ArduinoApi`, `prefix: 'arduino'`)

Endpoints for interacting with the Arduino CLI daemon, managing hardware compilation, uploading firmware, configuring cores and libraries, and streaming serial data.

| Endpoint | Method | Request Payload | Response | Description |
| :--- | :--- | :--- | :--- | :--- |
| `init` | `POST` | `{ serialPort?: string, baudRate?: number }` | `void` | Initializes the Arduino CLI daemon and optionally opens a default serial connection. |
| `isReady` | `GET` | `void` | `boolean` | Checks if the Arduino CLI daemon is initialized and ready for commands. |
| `getVersion` | `GET` | `void` | `string` | Returns the installed Arduino CLI version string. |
| `listBoards` | `GET` | `void` | `BoardInfo[]` | Discovers and returns all currently connected physical microcontroller boards. |
| `listInstalledDevices` | `GET` | `void` | `Board[]` | Lists all boards supported by currently installed platforms/cores. |
| `listPlatforms` | `GET` | `void` | `Platform[]` | Lists all installed Arduino core platforms (e.g. `arduino:avr`). |
| `installPlatform` | `POST` | `{ platform: string }` | `void` | Downloads and installs a platform core package. |
| `uninstallPlatform` | `POST` | `{ platform: string }` | `void` | Uninstalls a platform core package. |
| `arePlatformsUpgradable` | `GET` | `void` | `boolean` | Checks whether any installed platform has newer versions available. |
| `upgradeAllPlatforms` | `POST` | `void` | `void` | Upgrades all installed platform cores to their latest versions. |
| `listLibraries` | `GET` | `void` | `Library[]` | Lists all installed Arduino libraries. |
| `installLibrary` | `POST` | `{ libraryId: string, version?: string }` | `void` | Installs an Arduino library by identifier and optional version. |
| `uninstallLibrary` | `POST` | `{ libraryId: string }` | `void` | Uninstalls an Arduino library by identifier. |
| `areLibrariesUpgradable` | `GET` | `void` | `boolean` | Checks whether any installed library has newer versions available. |
| `upgradeAllLibraries` | `POST` | `void` | `void` | Upgrades all installed libraries to their latest versions. |
| `compileCode` | `POST` | `{ code: string, board: Board }` | `string` | Compiles the provided C++/Arduino source code for the specified board and returns the build output path. |
| `uploadCode` | `POST` | `{ buildPath: string, board: Board & Port }` | `void` | Flashes the compiled binary from `buildPath` onto the target board via the specified port. |
| `openSerial` | `POST` | `{ serialPort?: string, baudRate?: number }` | `void` | Opens a serial connection on the designated port and baud rate. |
| `closeSerial` | `POST` | `void` | `void` | Closes the active serial connection. |
| `sendSerial` | `POST` | `{ data: string }` | `void` | Transmits raw text/bytes over the active serial connection. |
| `serialStatus` | `GET` | `void` | `boolean` | Checks if a serial connection is currently open. |
| `updateBaudRate` | `POST` | `{ baudRate: number }` | `void` | Updates the baud rate of the active serial connection. |

---

## 2. Device API (`DeviceApi`, `prefix: 'device'`)

Endpoints for discovering and querying board hardware definitions, pinout capabilities, and vendor identifiers.

| Endpoint | Method | Request Payload | Response | Description |
| :--- | :--- | :--- | :--- | :--- |
| `list` | `GET` | `void` | `Device[]` | Returns all discovered and registered board definitions from builtin, first-party, and third-party roots. |
| `by-fqbn` | `GET` | `{ fqbn: string }` | `Device \| null` | Returns the detailed device specification (pins, vendor IDs, capabilities) matching the given FQBN, or `null` if not found. |

---

## 3. Extension API (`ExtensionApi`, `prefix: 'extension'`)

Endpoints for discovering, loading, and bundling visual block extensions and custom code generators.

| Endpoint | Method | Request Payload | Response | Description |
| :--- | :--- | :--- | :--- | :--- |
| `list` | `GET` | `void` | `ExtensionCatalogEntry[]` | Lists all discovered extensions with their provenance origin (`builtin`, `first-party`, `third-party`) and manifest metadata. |
| `reload` | `POST` | `void` | `void` | Triggers a rescan of extension directories and updates the extension registry. |
| `bundle` | `GET` | `{ id: string }` | `string` | Generates or retrieves the bundled standalone JavaScript code for the specified extension identifier. |
| `install` | `POST` | `{ source: string, type: 'local' \| 'zip' \| 'git' }` | `void` | Installs a new extension from a local directory, ZIP file, or Git repository. |
| `uninstall` | `POST` | `{ id: string }` | `void` | Uninstalls a third-party extension by its identifier. |

---

## 4. Logging API (`LoggingApi`, `prefix: 'logging'`)

Endpoints for routing frontend diagnostic events to the centralized backend logging subsystem.

| Endpoint | Method | Request Payload | Response | Description |
| :--- | :--- | :--- | :--- | :--- |
| `log` | `POST` | `LogEntry` (`{ level: LogLevel, message: string, meta?: Record<string, unknown> }`) | `void` | Writes a log message to the backend Winston logger (supporting `debug`, `info`, `warn`, and `error` levels). |


