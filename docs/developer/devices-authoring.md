# Device Authoring Guide

This guide explains how to create, structure, and validate custom device and board definitions for Ardublocks.

## 1. Overview

Devices represent physical microcontroller boards (e.g., Arduino Uno, Arduino Nano, ESP32). A device definition supplies the hardware metadata needed for:
- Board selection in the UI.
- Pin validation and pin dropdowns in Blockly blocks.
- USB vendor and product detection (WebUSB, WebSerial, and Desktop port detection).
- Automatic hardware capability filtering (e.g., analog pins, PWM capabilities).
- Target FQBN (Fully Qualified Board Name) passed to `arduino-cli` during compilation and flashing.

## 2. Directory Layout and FQBN Resolution

Devices are stored in a hierarchical directory layout matching their FQBN structure:

```
<root>/<vendor>/<family>/<board>/definition.json
```

The directory path corresponds directly to the FQBN using `:` separators:

| Folder Path | Derived FQBN |
| :--- | :--- |
| `arduino/avr/uno/definition.json` | `arduino:avr:uno` |
| `arduino/avr/nano/definition.json` | `arduino:avr:nano` |
| `esp32/esp32/esp32da/definition.json` | `esp32:esp32:esp32da` |

### Discovery Roots

The backend `DeviceCatalogService` scans the following root directories:
- **Built-in**: `src/devices/builtin/` (shipped with the core application)
- **First-party**: `src/devices/first-party/` (official additional boards)
- **Third-party**: `~/.ardublocks/devices/` (user-installed custom board definitions)

## 3. Definition Specification (`definition.json`)

Each `definition.json` must conform to the [Device Definition Schema](devices/schema.json) and deserialize to the `DeviceData` interface in `src/contracts/types/Devices.ts`.

### Top-Level Fields

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `fqbn` | `string` | Yes | Fully qualified board name. **Must strictly match the directory path.** |
| `name` | `string` | Yes | Display name shown in the UI (e.g., `"Arduino Uno"`). |
| `manufacturer` | `string` | Yes | Board manufacturer (e.g., `"Arduino"`, `"Espressif"`). |
| `description` | `string` | Yes | Detailed description of the board and architecture. |
| `pins` | `DevicePin[]` | Yes | Array of pin definitions available on the board. |
| `vendors` | `VendorInfo[]` | Yes | USB vendor and product IDs used for hardware auto-detection. |
| `capabilities` | `string[]` | Yes | List of functional capabilities supported by the board. |

### `DevicePin` Structure

Each entry in `pins` specifies a hardware pin:

```json
{
    "pinId": 3,
    "type": ["digital", "pwm"],
    "label": "D3"
}
```

- `pinId` (`number | string`): The code-level identifier used in generated Arduino C++ code (e.g., `0`, `13`, `"A0"`).
- `type` (`PinType[]`): Array containing one or more of:
  - `"digital"`: Supports digital I/O (`digitalRead`, `digitalWrite`, `pinMode`).
  - `"analog"`: Supports analog reading (`analogRead`).
  - `"pwm"`: Supports pulse-width modulation / analog writing (`analogWrite`).
  - `"special"`: Dedicated pins (e.g., UART TX/RX, I2C SDA/SCL, SPI SCK).
- `label` (`string`, optional): User-friendly label displayed in block dropdown menus (defaults to `pinId` if omitted).

### `VendorInfo` Structure

Used to match physical USB devices connected to the host system:

```json
{
    "vendorId": "9025",
    "productId": "67"
}
```

- `vendorId` (`string | number`): USB Vendor ID in decimal or hexadecimal (`"0x2341"` or `"9025"`).
- `productId` (`string | number`): USB Product ID in decimal or hexadecimal (`"0x0043"` or `"67"`).

## 4. Complete Example

Below is a complete example of `src/devices/builtin/arduino/avr/uno/definition.json`:

```json
{
    "fqbn": "arduino:avr:uno",
    "name": "Arduino Uno",
    "manufacturer": "Arduino",
    "description": "Arduino Uno is a microcontroller board based on the ATmega328P.",
    "pins": [
        { "pinId": 0, "type": ["digital", "special"], "label": "RX0" },
        { "pinId": 1, "type": ["digital", "special"], "label": "TX1" },
        { "pinId": 2, "type": ["digital"], "label": "D2" },
        { "pinId": 3, "type": ["digital", "pwm"], "label": "D3" },
        { "pinId": 4, "type": ["digital"], "label": "D4" },
        { "pinId": 5, "type": ["digital", "pwm"], "label": "D5" },
        { "pinId": 6, "type": ["digital", "pwm"], "label": "D6" },
        { "pinId": 7, "type": ["digital"], "label": "D7" },
        { "pinId": 8, "type": ["digital"], "label": "D8" },
        { "pinId": 9, "type": ["digital", "pwm"], "label": "D9" },
        { "pinId": 10, "type": ["digital", "pwm"], "label": "D10" },
        { "pinId": 11, "type": ["digital", "pwm"], "label": "D11" },
        { "pinId": 12, "type": ["digital"], "label": "D12" },
        { "pinId": 13, "type": ["digital"], "label": "D13" },
        { "pinId": "A0", "type": ["analog"], "label": "A0" },
        { "pinId": "A1", "type": ["analog"], "label": "A1" },
        { "pinId": "A2", "type": ["analog"], "label": "A2" },
        { "pinId": "A3", "type": ["analog"], "label": "A3" },
        { "pinId": "A4", "type": ["analog"], "label": "A4" },
        { "pinId": "A5", "type": ["analog"], "label": "A5" }
    ],
    "vendors": [
        { "vendorId": "9025", "productId": "67" },
        { "vendorId": "9025", "productId": "1" },
        { "vendorId": "10755", "productId": "67" },
        { "vendorId": "9025", "productId": "579" },
        { "vendorId": "9025", "productId": "106" }
    ],
    "capabilities": [
        "digitalRead",
        "digitalWrite",
        "pinMode",
        "analogRead",
        "analogWrite",
        "time_delay",
        "time_delay_microseconds",
        "time_millis",
        "time_micros"
    ]
}
```

## 5. Validation Rules and Error Handling

1. **Path-to-FQBN Match**: The `fqbn` property inside `definition.json` must exactly match the path derived from `<vendor>/<family>/<board>`. If mismatched, the definition is rejected and logged as an error.
2. **JSON Schema Compliance**: All required fields (`fqbn`, `name`, `manufacturer`, `description`, `pins`, `vendors`, `capabilities`) must be present and valid.
3. **Fail-Closed Loading**: Invalid or corrupt device files are safely skipped during discovery and logged via Winston backend logging without crashing the catalog service.

