# Extension Authoring Guide

This guide provides a comprehensive walkthrough for building, packaging, and testing extensions in Ardublocks.

---

## 1. Scope and Concepts

An extension in Ardublocks is a self-contained package that contributes custom visual programming capabilities to the editor. Extensions can provide:
- **Blockly Block Definitions**: Custom blocks with inputs, dropdowns, icons, and connection rules.
- **Toolbox Category Definitions**: Categories and flyout structures for the Blockly toolbox.
- **Code Generators**: Code emission functions for target languages (currently `arduino` / C++).
- **Library Dependencies**: Automatic Arduino library requirements needed by generated code.
- **Lifecycle Hooks**: Optional `activate` and `deactivate` hooks to access editor and hardware services.

> [!NOTE]
> Device profiles (pin mappings, FQBNs) are authored separately from extensions. See the [Device Authoring Guide](./devices-authoring.md).

---

## 2. Directory Layout and File Structure

Extensions are stored in dedicated directories identified by their unique extension ID:

```
<root>/<extension-id>/
├── manifest.json       # Required metadata and contribution flags
├── index.ts            # Entry point exporting the extension definition
├── blocks.ts           # Block definitions (JSON or JS factories)
├── toolbox.ts          # Toolbox category and item definitions
├── generator.ts        # Language code generation handlers
└── names.ts            # Constant identifiers for block types
```

### Discovery Roots

- **Built-in Extensions**: `src/extensions/builtin/<extension-id>/`
- **First-Party Extensions**: `src/extensions/first-party/<extension-id>/`
- **Third-Party Extensions**: `~/.ardublocks/extensions/<extension-id>/`

---

## 3. The Extension Manifest (`manifest.json`)

The manifest is validated against the [Extension Manifest v1 Schema](./extensions/schema.json). For complete field specifications, refer to the [Manifest v1 Reference](./extensions/extension-manifest-v1.md).

```json
{
    "manifestVersion": 1,
    "id": "io",
    "name": "I/O Blocks",
    "version": "1.0.0",
    "license": "MIT",
    "description": "Digital and analog pin operations for Arduino.",
    "authors": [
        {
            "name": "David Raichle",
            "url": "https://github.com/StrableD"
        }
    ],
    "entry": "./index.ts",
    "contributions": {
        "blocks": true,
        "toolbox": true,
        "generators": ["arduino"]
    },
    "libraries": {
        "arduino": [
            {
                "name": "Servo",
                "version": "1.2.1"
            }
        ]
    }
}
```

---

## 4. Authoring Extensions using the SDK

Ardublocks provides an SDK in `src/features/extensions/sdk.ts` to construct type-safe extensions.

### 4.1 Entry Point (`index.ts`)

Export a default or named `Extension` object created via `defineExtension()`:

```ts
import { defineExtension, ExtensionContext } from '@ardublocks/extensions/sdk';
import { io as generator } from './generator';
import { io as blocks, activate as blockActivate } from './blocks';
import { ioToolbox as toolbox } from './toolbox';

const activate = (ctx: ExtensionContext) => {
    // Optional startup logic, workspace subscriptions, or service access
    blockActivate(ctx);
};

const deactivate = (ctx: ExtensionContext) => {
    // Optional cleanup logic
};

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        }
    },
    activate,
    deactivate
});
```

### 4.2 Defining Blocks (`blocks.ts`)

Blocks can be defined statically via standard Blockly JSON format or dynamically using a factory function:

```ts
import { defineBlocks, ExtensionContext } from '@ardublocks/extensions/sdk';
import { IONames } from './names';

export const io = defineBlocks({
    [IONames.DIGITAL_WRITE]: {
        type: IONames.DIGITAL_WRITE,
        message0: 'digital write pin %1 to %2',
        args0: [
            {
                type: 'field_dropdown',
                name: 'PIN',
                options: [['13', '13'], ['12', '12']]
            },
            {
                type: 'field_dropdown',
                name: 'VALUE',
                options: [['HIGH', 'HIGH'], ['LOW', 'LOW']]
            }
        ],
        previousStatement: null,
        nextStatement: null,
        colour: 230,
        tooltip: 'Write a digital value (HIGH/LOW) to a pin'
    }
});
```

### 4.3 Defining the Toolbox (`toolbox.ts`)

Toolbox definitions use the standard Blockly Toolbox category structure:

```ts
import { ToolboxItemInfo } from 'blockly/core/utils/toolbox';
import { IONames } from './names';

export const ioToolbox: ToolboxItemInfo = {
    kind: 'category',
    name: 'Input/Output',
    colour: '#4C97FF',
    contents: [
        {
            kind: 'block',
            type: IONames.DIGITAL_WRITE
        }
    ]
};
```

### 4.4 Implementing Code Generators (`generator.ts`)

Generators implement `forBlock` functions that translate block configurations into C++/Arduino code:

```ts
import type { Block } from 'blockly';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions';
import { IONames } from './names';

// Statement block generator (returns code string with trailing newline)
const digitalWrite = function (block: Block, _generator: CodeGenerator): string {
    const pin = block.getFieldValue('PIN');
    const value = block.getFieldValue('VALUE');
    return `digitalWrite(${pin}, ${value});\n`;
};

// Expression block with return value (returns tuple [codeString, operatorPrecedence])
const digitalRead = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const pin = block.getFieldValue('PIN');
    return [`digitalRead(${pin})`, Order.UNARY_POSTFIX];
};

export const io = {
    [IONames.DIGITAL_WRITE]: digitalWrite,
    [IONames.DIGITAL_READ]: digitalRead
};
```

### 4.5 Localizing Blocks and Toolboxes (`messages`)

Extensions can contribute localized message dictionaries to `contributes.messages`. Strings are keyed by BCP-47 locale code (`en`, `de`, etc.):

```ts
export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        },
        messages: {
            en: {
                IO_CATEGORY: 'Input / Output',
                IO_DIGITAL_WRITE_MSG: 'digital write pin %1 to %2',
                IO_DIGITAL_WRITE_TOOLTIP: 'Write a digital value (HIGH/LOW) to a pin'
            },
            de: {
                IO_CATEGORY: 'Ein- / Ausgabe',
                IO_DIGITAL_WRITE_MSG: 'digital schreibe Pin %1 auf %2',
                IO_DIGITAL_WRITE_TOOLTIP: 'Schreibt einen digitalen Wert (HIGH/LOW) an einen Pin'
            }
        }
    }
});
```

#### Referencing Messages in Blocks and Toolboxes
- In JSON block definitions and tooltips, use `%{BKY_KEY_NAME}` (e.g. `message0: '%{BKY_IO_DIGITAL_WRITE_MSG}'`, `tooltip: '%{BKY_IO_DIGITAL_WRITE_TOOLTIP}'`).
- In toolbox categories, use `name: '%{BKY_IO_CATEGORY}'` to enable automatic translation when the user switches languages.
- **Layered Fallback**: English (`en`) is loaded as a baseline. When a user selects another locale, any untranslated keys safely fall back to their English equivalents.

---

## 5. Generator Backbone Contracts and Utilities

The Arduino code generator maintains code segments across compilation units:
- `generator.definitions_`: Global definitions, function prototypes, and constants.
- `generator.setups_`: Statements inserted inside Arduino's `setup()` function.
- `generator.includes_`: Header includes (e.g., `#include <Servo.h>`).

### Example of Adding Setup Code or Includes

```ts
const initServo = function(block: Block, generator: CodeGenerator): string {
    const pin = block.getFieldValue('PIN');
    generator.includes_['servo'] = '#include <Servo.h>';
    generator.definitions_['servo_inst'] = 'Servo myServo;';
    generator.setups_['servo_attach'] = `myServo.attach(${pin});`;
    return '';
};
```

---

## 6. Security and Validation Pipeline

When an extension is loaded:
1. **Static Validation**: `manifest.json` is validated against schema constraints and semantic requirements.
2. **Screening**: Extension source code is inspected to disallow malicious patterns and verify exported contribution interfaces.
3. **Bundling**: Code is bundled into an isolated, self-contained module via `esbuild`.
4. **Lifecycle Activation**: Handlers are registered and the `activate()` hook is invoked.

Any failure transitions the extension into the `ERROR` state and skips registration, protecting runtime stability.
