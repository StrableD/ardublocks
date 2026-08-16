# Extension Format v1

An extension for Ardublocks is a package that adds new blocks, toolbox categories, code generators, and library dependencies to the Ardublocks visual editor.
An extension is defined by a manifest file named `manifest.json`, located in the root directory of the extension package.

---

## 1. Overview

The extension manifest is a JSON file conforming to the [Extension Manifest v1 JSON Schema](./schema.json).
All required properties must be present and non-empty for the manifest to be valid. Optional properties supply extra metadata or dependencies.

### Required Properties

- `manifestVersion` (`integer`): The version of the manifest schema. Must be exactly `1`.
- `id` (`string`): A unique identifier for the extension (e.g., `"io"`, `"com.example.sensors"`). Duplicate IDs will cause conflict errors during loading.
- `name` (`string`): Human-readable display name presented in the UI extension catalog.
- `version` (`string`): Semantic version string in `"major.minor.patch"` format (e.g., `"1.0.0"`).
- `license` (`string`): The license identifier under which the extension is distributed. This can be:
  - An SPDX license identifier from the OSI/FSF approved list (e.g., `"MIT"`, `"Apache-2.0"`, `"GPL-3.0-only"`).
  - A relative reference to a license file in the extension root (e.g., `"LICENSE"`, `"LICENSE.txt"`, `"LICENSE.md"`).
- `entry` (`string`): Relative path to the JavaScript/TypeScript entry point file from the extension root (e.g., `"./index.ts"`, `"./src/index.js"`). The entry point must export the extension definition satisfying the `Extension` contract.
- `contributions` (`object`): Declares what capabilities the extension provides:
  - `blocks` (`boolean`): Whether custom Blockly block definitions are provided.
  - `toolbox` (`boolean`): Whether a custom Blockly toolbox category or flyout is provided.
  - `generators` (`string[]`): Array of target language identifiers for which code generators are exported (e.g., `["arduino"]`).

### Optional Properties

- `description` (`string`): A brief description of what the extension does.
- `authors` (`AuthorInfo[]`): Array of author metadata objects:
  - `name` (`string`, required): Author's name.
  - `email` (`string`, optional): Contact email address.
  - `url` (`string`, optional): Website or GitHub profile URL.
- `repository` (`string`): URL of the source code repository (must be a valid URI).
- `libraries` (`Record<string, LibraryDependency[]>`): An object mapping language names (e.g., `"arduino"`) to an array of required library dependencies:
  - `name` (`string`, required): Name of the Arduino library (e.g., `"Servo"`, `"Adafruit NeoPixel"`).
  - `version` (`string`, optional): Semantic version requirement for the library. If omitted, the latest compatible version is used.

---

## 2. Validation Rules

1. `manifestVersion` must equal `1`.
2. `id` must be non-empty and unique across all loaded extensions.
3. If `contributions.blocks` is `true`, block definitions must be exported by the entry point.
4. If `contributions.toolbox` is `true`, toolbox definition must be exported by the entry point.
5. For every language declared in `contributions.generators`, corresponding `forBlock` code generators must be provided for all contributed blocks.
6. Failures in validation result in structured error codes and prevent the extension from activating without destabilizing other extensions.


## Example Manifest

A minimal example of an extension manifest file is shown below:

```json
{
    "manifestVersion": 1,
    "id": "com.example.myextension",
    "name": "My Extension",
    "version": "1.0.0",
    "license": "MIT",
    "entry": "./index.ts",
    "contributions": {
        "blocks": true,
        "toolbox": true,
        "generators": ["arduino"]
    }
}
```

A full example of an extension manifest file with all properties is shown below:

```json
{
    "manifestVersion": 1,
    "id": "com.example.myextension",
    "name": "My Extension",
    "version": "1.0.0",
    "license": "MIT",
    "description": "This is an example extension for Ardublocks.",
    "authors": [
        {
            "name": "John Doe",
            "email": "john.doe@example.com",
            "url": "https://example.com/johndoe"
        },
        {
            "name": "Jane Smith",
            "email": "jane.smith@example.com",
            "url": "https://example.com/janesmith"
        }
    ],
    "repository": "https://github.com/example/myextension",
    "entry": "./src/",
    "contributions": {
        "blocks": true,
        "toolbox": true,
        "generators": ["arduino"]
    },
    "libraries": {
        "arduino": [
            {
                "name": "MyLibrary",
                "version": "1.0.0"
            },
            {
                "name": "AnotherLibrary"
            }
        ]
    }
}
```

## Compatibility

This document defines Extension Format v1.

An extension is considered compatible only if all conditions below are true:

1. manifestVersion is exactly 1.
2. The running Ardublocks version supports Extension Format v1.
3. The manifest passes schema and semantic validation.

Current support window:

1. Ardublocks versions from 1.0.0 up to, but not including, 2.0.0 support Extension Format v1.
2. Extensions outside this window may be rejected.

Required loader behavior:

1. If manifestVersion is greater than the highest supported version, Ardublocks must reject the extension with a clear error.
2. If required fields are missing or invalid, Ardublocks must reject the extension with a clear error.
3. If the resolved extension does not export the defined contributions, Ardublocks must reject the extension with a clear error.

Optional future compatibility mode:

1. Forward-tolerant mode: unknown optional fields may be ignored, but required semantics must still pass validation.
2. Capability-based mode: a future requires field may declare needed capabilities, and Ardublocks loads the extension only when all required capabilities are available.

Notes:

1. Compatibility means load eligibility, not guaranteed runtime correctness for unrelated platform changes.
2. Validation failures should return stable error codes for tooling and diagnostics.

## Error Codes

The validation of the extension manifest can result in the following error codes if the manifest is considered invalid:

- `EXT_MANIFEST_INVALID`: The manifest has the wrong format.
- `EXT_MANIFEST_INVALID_VERSION`: The `manifestVersion` property is not set to `1`.
- `EXT_MANIFEST_DUPLICATE_ID`: The `id` property is not unique and is already used by another extension.
- `EXT_MANIFEST_MISSING_PROPERTY`: A required property is empty or missing from the manifest file. This is recursive, so if a required property is missing from a nested object (e.g., a block or programming language), it will also trigger this error code.
- `EXT_DUPLICATE_BLOCK_TYPE`: A block defined in the `blocks` property has a `type` property that is not unique and is already used by another block in the same extension.
- `EXT_MISSING_GENERATOR_KEY`: A code generator specified in the `codeGenerator` property of a programming language does not have a code generation function defined for a block that supports that language.
- `EXT_INVALID_GENERATOR_LANGUAGE`: A programming language is provided for the `generators` property that is not currently supported by Ardublocks.
- `EXT_DUPLICATE_GENERATOR_KEY`: A block type has more than one generating function registered for the code generation for a programming language.
- `EXT_INVALID`: The given extension has a wrong export format (not an object).
- `EXT_MISSING_PROPERTY`: A property defined in the manifest is missing from the exported extension.
- `EXT_INVALID_PROPERTY`: The exported property of the extension doesn't have the expected format.
