# Arduino CLI Bundle

This directory contains the Arduino CLI binaries for different platforms.

## Structure

```
arduino-cli/
├── README.md
├── download-arduino-cli.js  # Script to download CLI binaries
├── linux/
│   └── arduino-cli
├── darwin/
│   └── arduino-cli
└── win32/
    └── arduino-cli.exe
```

## Arduino CLI Integration

The ArduinoManager automatically detects and uses the appropriate Arduino CLI binary for the current platform.

### Supported Features

- Board detection and management
- Core installation (AVR, ESP32, etc.)
- Sketch compilation
- Library management
- Configuration management

### Size Optimization

To keep the bundle size small, we include only essential cores:
- arduino:avr (Uno, Nano, Pro Mini, etc.)
- arduino:megaavr (Uno WiFi Rev2, Nano Every)
- ESP32 cores (optional, can be installed on demand)

## Usage

The Arduino CLI is automatically initialized when the ArduinoManager is created:

```typescript
const arduinoManager = new ArduinoManager();
await arduinoManager.detectBoards();
const result = await arduinoManager.compileSketch(code, 'arduino:avr:uno');
```

## Manual Download

If you need to update the Arduino CLI version:

```bash
node download-arduino-cli.js
```

This will download the latest Arduino CLI for all supported platforms.