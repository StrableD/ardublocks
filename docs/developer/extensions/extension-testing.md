# Extension Testing Framework

This document describes the extension testing framework provided by Ardublocks for writing robust unit and integration tests for extensions.

The testing utilities reside in `tests/` and `packages/extensions/` and integrate with **Vitest** and **Blockly**.

---

## Overview

A complete extension test setup validates four key aspects of an extension:

1. **Block Configurations (`blocks.ts`)**: Ensures block types are correctly registered in Blockly, inspects block inputs/fields, and verifies dynamic dropdown options (e.g. board pin capabilities).
2. **Code Generators (`generator.ts`)**: Tests block generator handlers in isolation to verify generated target code (e.g. C++/Arduino code) and operator precedence (`Order`).
3. **Generated Code Logic**: Validates fallback handling for missing or un-connected input values.
4. **Workflow Around Extensions**: Validates full extension lifecycle activation/deactivation, toolbox registration, and end-to-end workspace code generation (`setup()`, `loop()`, `#include` directives, and global definitions).

---

## Architecture of `ExtensionTester`

`ExtensionTester` provides a mock environment containing:
- A headless **Blockly Workspace** (`Blockly.Workspace`).
- Mocked **DeviceService** and **ArduinoService** instances (with customizable device profiles and pins).
- An **ExtensionRegister** instance connected to the active **CodeGenerator** (`arduinoGenerator`).
- An **ExtensionContext** (`ctx`) matching the exact structure passed to extension `activate(ctx)` hooks.

```
+-------------------------------------------------------------------+
|                        ExtensionTester                            |
|                                                                   |
|  +---------------------+   +----------------------------------+  |
|  |  ExtensionRegister  |   |   Headless Blockly Workspace     |  |
|  +----------+----------+   +----------------+-----------------+  |
|             |                               |                     |
|             v                               v                     |
|  +---------------------+   +----------------------------------+  |
|  |  ArduinoGenerator   |   |   ExtensionContext (ctx)         |  |
|  | (registerBlockGen)  |   |   (Mock Device & Arduino Svcs)   |  |
|  +---------------------+   +----------------------------------+  |
+-------------------------------------------------------------------+
```

---

## Quick Start Guide

### Basic Test Template

```typescript
import { createExtensionTester, ExtensionTester } from '@tests/shared/extension-tester';
import myExtension from '@/extensions/first-party/my-extension';
import { MyNames } from '@/extensions/first-party/my-extension/names';

describe('My Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(myExtension, 'my-extension-id');
    });

    afterEach(() => {
        tester.dispose();
    });

    it('registers block definitions', () => {
        expect(tester.isBlockDefined(MyNames.MY_BLOCK)).toBe(true);
    });

    it('generates expected code', () => {
        const block = tester.createBlockWithFields(MyNames.MY_BLOCK, { PARAM: 'val' });
        const code = tester.generateBlockCode(block);
        expect(code).toBe('myFunction("val");\n');
    });
});
```

---

## Testing Scenarios & Utilities

### 1. Testing Block Configurations (`blocks.ts`)

Use `ExtensionTester` to verify that blocks are defined, examine connections, and validate dynamic dropdown options.

```typescript
// Check if block type is registered
expect(tester.isBlockDefined('io_digital_read')).toBe(true);

// Create a block instance
const block = tester.createBlock('io_digital_read');

// Verify connection types
expect(block.outputConnection).not.toBeNull(); // Output block
expect(block.previousConnection).not.toBeNull(); // Statement block

// Verify dynamic dropdown options based on mock device pins
const options = tester.getDropdownOptions(block, 'PIN');
expect(options).toEqual([
    ['LED_BUILTIN', '13'],
    ['PWM Pin 3', '3']
]);
```

### 2. Testing Board-Dependent Blocks (`io` Extension)

For blocks whose fields depend on device pin types (digital, analog, PWM), pass custom pin configurations to `createExtensionTester`:

```typescript
import { PinType } from '@/contracts/types/Devices';

const tester = createExtensionTester({
    pins: [
        { pinId: 13, type: [PinType.DIGITAL], label: 'LED_BUILTIN' },
        { pinId: 'A0', type: [PinType.ANALOG], label: 'Analog 0' }
    ]
});
```

### 3. Testing Code Generators (`generator.ts`)

Test single blocks or blocks with connected child inputs:

```typescript
// Test simple block code generation
const block = tester.createBlockWithFields('serial_print', { VALUE: 'Hello', NEWLINE: 'TRUE' });
const code = tester.generateBlockCode(block);
expect(code).toBe("Serial.println('Hello');\n");

// Test expression/output blocks returning code and precedence Order
const millisBlock = tester.createBlock('time_millis');
expect(tester.generateBlockCode(millisBlock)).toEqual(['millis()', Order.UNARY_POSTFIX]);
```

#### Connecting Value Inputs in Tests

```typescript
const delayBlock = tester.createBlock('time_delay');
const numberBlock = tester.createBlockWithFields('math_number', { NUM: 1000 });

// Connect child output block into DURATION input of parent block
tester.connectValueInput(delayBlock, 'DURATION', numberBlock);

expect(tester.generateBlockCode(delayBlock)).toBe('delay(1000);\n');
```

#### Connecting Sequential Statements

```typescript
const pinModeBlock = tester.createBlockWithFields('io_pin_mode', { PIN: '13', MODE: 'OUTPUT' });
const digitalWriteBlock = tester.createBlockWithFields('io_digital_write', { PIN: '13', VALUE: 'HIGH' });

// Connect statement blocks sequentially
tester.connectNext(pinModeBlock, digitalWriteBlock);
```

### 4. Testing End-to-End Workspace Workflow

Generate the full C++/Arduino sketch for all blocks currently placed in the workspace:

```typescript
const setupBlock = tester.createBlockWithFields('serial_begin', { BAUD_RATE: '9600' });
const fullSketch = tester.generateWorkspaceCode();

expect(fullSketch).toContain('Serial.begin(9600);');
expect(fullSketch).toContain('void setup()');
expect(fullSketch).toContain('void loop()');
```

---

## `ExtensionTester` API Reference

### Constructor Options (`ExtensionTesterOptions`)

| Option | Type | Description | Default |
| :--- | :--- | :--- | :--- |
| `pins` | `DevicePin[]` | Custom pins array for testing pin-dependent blocks. | Default Uno pins |
| `device` | `Device` | Custom `Device` instance for `getCurrentDevice()`. | Arduino Uno |
| `language` | `string` | Target coding language. | `'arduino'` |
| `generator` | `ArduinoGenerator` | Custom code generator instance. | `arduinoGenerator` |

### Methods

| Method | Signature | Description |
| :--- | :--- | :--- |
| `activateExtension` | `(ext: Extension, id?: string) => Promise<void>` | Registers and activates an extension. |
| `deactivateExtension` | `(id?: string) => Promise<void>` | Deactivates an extension by ID. |
| `isBlockDefined` | `(type: string) => boolean` | Returns true if block type is registered. |
| `createBlock` | `(type: string) => Blockly.Block` | Instantiates a block on the workspace. |
| `createBlockWithFields` | `(type: string, fields: Record<string, any>) => Blockly.Block` | Instantiates block and populates fields. |
| `connectValueInput` | `(parent: Block, inputName: string, child: Block) => void` | Connects child output to parent value input. |
| `connectStatement` | `(parent: Block, inputName: string, child: Block) => void` | Connects child to parent statement input. |
| `connectNext` | `(prev: Block, next: Block) => void` | Connects two statement blocks in sequence. |
| `getDropdownOptions` | `(block: Block, fieldName: string) => [string, string][]` | Returns dropdown options array. |
| `generateBlockCode` | `(block: Block) => string \| [string, number]` | Generates code for a single block. |
| `generateWorkspaceCode` | `() => string` | Generates complete sketch code for workspace. |
| `clearWorkspace` | `() => void` | Clears all blocks from the workspace. |
| `dispose` | `() => void` | Disposes workspace and resets generator state. |

---

## Running Extension Tests

Run all extension domain tests:

```bash
wails3 task test:extensions
```

Run tests for a specific extension file with Vitest:

```bash
npx vitest run --project=extensions extensions/first-party/servo/
```
