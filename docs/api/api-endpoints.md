# API Endpoints

## Existing APIs

- `ArduinoApi`
- `DeviceApi`
- `ExtensionApi`

### Arduino API routes

- `POST init – { serialPort?: string, baudRate?: number } => void`: Initialize the arduino cli before use.
- `GET isReady – {} => boolean`: Checks if the arduino cli can be used.
- `GET getVersion – {} => string`: Gets the version of the arduino cli used.
- `GET listBoards – {} => BoardInfo[]`: Lists all currently connected boards.
- `POST installPlatform – { platform: string } => void`: Installs a platform (core) on the arduino cli.
- `GET listInstalledDevices – {} => Board[]`: Lists all devices/boards for which the arduino cli has cores installed.
- `POST compileCode – { code: string, board: Board } => string`: Compiles the provided code for the board and returns the path where the compiled code is.
- `POST uploadCode – { buildPath: string, board: Board & Port } => void`: Uploads the compiled code from the given path onto the provided board using the port.
- `POST openSerial – { serialPort?: string, baudRate?: number } => void`: Opens a serial connection on the given serial port with the given baud rate.
- `POST closeSerial – {} => void`: Closes the open serial connection.
- `POST sendSerial – { data: string } => void`: Sends data via the serial connection to the device.
- `GET serialStatus – {} => boolean`: Checks if the serial connection is open.
- `POST updateBaudRate – { baudRate: number } => void`: Updates the baud rate for the serial connection.

### Device API routes

- `GET list – {} => Device[]`: Lists all available devices that are registered and provided as devices.
- `GET by-fqbn – { fqbn: string } => Device | null`: Gets the device for the given fqbn or null if it's not registered.

### Extension API routes

- `GET list – {} => ExtensionCatalogEntry[]`: Lists all discoverd and registered extensions with its origin and the manifest.
- `POST reload – {} => void`: Reloads the registered and discovered extensions.
- `GET bundle – { id: string } => string`: Gets the bundle as a string of an extension with the given id.
