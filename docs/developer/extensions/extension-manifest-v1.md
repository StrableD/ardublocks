# Extension Format v1

An extension for Ardublocks is a package that adds new blocks and generators to the Ardublocks editor. 
It can be used to add support for new devices, libraries, programming languages, or custom functionality. 
An extension is defined by a manifest file, which describes the extension's metadata, blocks, generators, and other resources.

## Overview

The extension manifest is a JSON file. 
It contains the properties as described below. 
The manifest file must be named `manifest.json` and has to be located in the root directory of the extension package. 
All required properties must be included in the manifest file for the extension to be valid. 
Optional properties can be included to provide additional information about the extension, but they are not required for the extension to function.

### Required Properties

- `manifestVersion`: The version of the extension manifest format. 
This should be an integer that indicates the version of the manifest format being used. 
For this version of the extension format, the value must be `1`. 
This is used to ensure compatibility between the extension and the Ardublocks editor, and to allow for future updates to the extension format without breaking existing extensions.
- `id`: A unique identifier for the extension. 
This should be a string that is not used by any other extension, and it will be used to reference the extension in the Ardublocks editor. 
If two extensions have the same `id`, it will cause a conflict and may prevent the second loaded extension from being loaded.
- `name`: The name of the extension. 
This is the name that will be displayed in the Ardublocks editor when the extension is installed. 
There can be multiple extensions with the same name, but they must have different `id` values to avoid conflicts.
- `version`: The version of the extension. 
This should be a string in the format "major.minor.patch", where major, minor, and patch are integers that represent the version of the extension. 
This is used to manage updates and compatibility with the Ardublocks editor.
- `license`: The license under which the extension is released. 
This should be a string that specifies the license for the extension, such as "MIT", "GPL-3.0", or "Apache-2.0". 
This is used to inform users about the terms of use and distribution for the extension. 
The license name must be provided or else the extension will be considered invalid and may not be loaded by the Ardublocks editor. 
It can be either a standard open source license identifier (from the SPDX License List with a yes for FSF Free/Libre or OSI Approved, see https://spdx.org/licenses/),
a file named `LICENSE` with or without an `md` or `txt` extension in the root of the extension package, or a custom license file (only `md` and `txt` files are allowed) with the name specified here.
- `blocks`: An array of block metadata. 
Each block needs to follow the [Blockly block definition format](https://developers.google.com/blockly/guides/create-custom-blocks/overview) and have a unique `type` property. 
This is used to identify the block and reference it in the Ardublocks editor. 
Each name of the language in the `supportedLanguages`has to match the name of a language in the `programmingLanguages` property to ensure that the block is applied to the correct programming language in the Ardublocks editor.
- `programmingLanguages`: An array of programming language metadata. 
Each language needs to have a `name` property that specifies the programming language for which the generators are defined. 
This is used to organize the generators and ensure that they are applied to the correct programming language in the Ardublocks editor. 
Each language must also have a `codeGenerator` property that identifies the code generator to use for that language. 
This code generator has to have a code generation function for each block defined in the `blocks` property that supports that language. 
The code generator should follow the [Blockly code generator format](https://developers.google.com/blockly/guides/create-custom-blocks/code-generation/overview).

### Optional Properties

- `description`: A brief description of the extension. 
This is a string that provides an overview of what the extension does and what features it offers. 
This is displayed in the Ardublocks editor when the extension is installed.
- `authors`: An array of author metadata. 
Each author needs to have a `name` defined, and can optionally have an `email` and `url` property. 
This is used to credit the creators of the extension and provide contact information for support or feedback.
- `repository`: A string to specify the URL of the extension's source code repository. 
This is used to provide access to the extension's source code and allow users to contribute or report issues.

## Validation Rules

The extension manifest must follow the structure and rules defined in this document to be considered valid. 
If the manifest is considered invalid, the Ardublocks editor may not load the extension. 
The following validation rules apply to the extension manifest:

1. The `manifestVersion` property must be set to `1` to indicate that the manifest follows the extension format v1.
2. The `id` property must be a unique string that is not used by any other extension. 
The easiest way to ensure uniqueness is to use a reverse domain name notation, such as `com.example.myextension`.
3. Every block defined in the `blocks` property must have a unique `type` property. 
The `type` property is used to identify the block and reference it in the Ardublocks editor, so it must be unique across all blocks defined in the extension.
4. Each block must have a `supportedLanguages` property that is an array of strings, where each string matches the `name` property of a programming language defined in the `programmingLanguages` property. 
This ensures that the block is applied to the correct programming language in the Ardublocks editor.
5. Each programming language defined in the `programmingLanguages` property must have a corresponding `codeGenerator` property.
The property is the registry key for the code generator.
This code generator must have a code generation function for each block defined in the `blocks` property that supports that language (see [Generator Resolution Rules](#generator-resolution-rules) below).
1. The manifest must include all required properties (`manifestVersion`, `id`, `name`, `version`, `license`, `blocks`, and `programmingLanguages`) for the extension to be considered valid. 
These properties all have to be non-empty (neither null nor a empty string). 
Optional properties can be included but are not required for the extension to function. 
Any unknown properties in the manifest will be ignored and will not affect the validity of the manifest.

### Generator Resolution Rules

For each programming language defined in the `programmingLanguages` property, a code generator must be specified using the `codeGenerator` property. 
This code generator has to have a code generation function for each block defined in the `blocks` property that supports that language. 

This means that for a block type `B` that supports a programming language `L`, there must be a code generation function defined in the code generator specified for language `L` that is exposed with the name `B`. 
This name has to be an exact, case-sensitive match. 
If a block supports multiple programming languages, there must be a code generation function defined for that block in each of the specified code generators for those languages. 
If a block does not have a code generation function defined for a supported programming language, the manifest will be considered invalid and the extension may not be loaded by the Ardublocks editor. 
It is important to ensure that all blocks have corresponding code generation functions for each supported programming language to ensure that the extension functions correctly in the Ardublocks editor.

## Example Manifest

A minimal example of an extension manifest file is shown below:

```json
{
    "manifestVersion": 1,
    "id": "com.example.myextension",
    "name": "My Extension",
    "version": "1.0.0",
    "license": "MIT",
    "blocks": [
        {
            "type": "my_block",
            "supportedLanguages": ["arduino"]
        }
    ],
    "programmingLanguages": [
        {
            "name": "arduino",
            "codeGenerator": "my_arduino_generator"
        }
    ]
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
    "blocks": [
        {
            "type": "my_block",
            "category": "My Category",
            "args": [
                {
                    "name": "ARG1",
                    "type": "input_value",
                    "check": "String"
                },
                {
                    "name": "ARG2",
                    "type": "input_statement",
                    "check": "Number"
                }
            ],
            "supportedLanguages": ["arduino"]
        }
    ],
    "programmingLanguages": [
        {
            "name": "arduino",
            "codeGenerator": "my_arduino_generator"
        }
    ]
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
3. If generator resolution rules fail for any block-language pair, Ardublocks must reject the extension.

Optional future compatibility mode:
1. Forward-tolerant mode: unknown optional fields may be ignored, but required semantics must still pass validation.
2. Capability-based mode: a future requires field may declare needed capabilities, and Ardublocks loads the extension only when all required capabilities are available.

Notes:
1. Compatibility means load eligibility, not guaranteed runtime correctness for unrelated platform changes.
2. Validation failures should return stable error codes for tooling and diagnostics.

## Error Codes

The validation of the extension manifest can result in the following error codes if the manifest is considered invalid:

- `EXT_MANIFEST_MISSING_PROPERTY`: A required property is empty or missing from the manifest file. This is recursive, so if a required property is missing from a nested object (e.g., a block or programming language), it will also trigger this error code.
- `EXT_MANIFEST_INVALID_VERSION`: The `manifestVersion` property is not set to `1`.
- `EXT_MANIFEST_DUPLICATE_ID`: The `id` property is not unique and is already used by another extension.
- `EXT_DUPLICATE_BLOCK_TYPE`: A block defined in the `blocks` property has a `type` property that is not unique and is already used by another block in the same extension.
- `EXT_UNKNOWN_LANGUAGE`: A block defined in the `blocks` property has a `supportedLanguages` entry that does not match any of the programming languages defined in the `programmingLanguages` property.
- `EXT_MISSING_GENERATOR_KEY`: A code generator specified in the `codeGenerator` property of a programming language does not have a code generation function defined for a block that supports that language.
- `EXT_DUPLICATE_GENERATOR_LANGUAGE`: A programming language defined in the `programmingLanguages` property has a `name` property that is not unique and is already used by another programming language in the same extension.
- `EXT_UNKNOWN_PROPERTY`: The manifest file contains an unknown property that is not defined in the extension format. This is a warning and does not affect the validity of the manifest, but it may indicate a typo or an unsupported feature in the manifest file.
- `EXT_INVALID_ACTIVATION_TRANSITION`: The extension activation process encountered an invalid state transition, such as trying to activate an already active extension or trying to deactivate an already inactive extension.