# Generator Completeness Rule

A extension must provide generator implementations for all declared block types and supported programming languages. This rule ensures that all blocks can be properly translated into code for the specified languages, preventing incomplete extensions that would lead to runtime errors or missing functionality.

As generating code for the used blocks is a core part of Ardublock, any block that cannot be generated for a supported language would break the user experience. Therefore, this rule is fail-closed: if any block lacks a generator for a supported language, the entire extension is rejected during validation.

## Rule Details

For each block type declared in the extension manifest, and for each programming language that the block supports, there must be a corresponding generator function provided by the extension. This means:

- If a block supports multiple languages, there must be generator functions for each of those languages.
- If a language is listed in the manifest's programmingLanguages, it must have generator functions for all block types that declare support for it.
- If any of these conditions are not met, the extension will fail validation and will not be loaded.

## Validation Process

When an extension is being validated, the following steps are taken to ensure compliance with the Generator Completeness Rule:

```mermaid
flowchart TD
   A[Start Validation] --> B{supportedLanguages declared?}
   B -- No --> C[_EXT_MANIFEST_MISSING_PROPERTY_: supportedLanguages]
   B -- Yes --> D{All supportedLanguages in programmingLanguages?}
   D -- No --> E[_EXT_UNKNOWN_LANGUAGE_: Unsupported language declared]
   D -- Yes --> F(Check generator mapping for each supported language)
   F --> G{{For each block type and supported language}}
   G -- END --> K[All checks passed]
   G --> H(block type, language pair) 
   H --> I{Code generator of language has handler for block type?}
   I -- No --> J[_EXT_MISSING_GENERATOR_KEY_: Missing generator for block type and language]
   I -- Yes --> L(Continue checking)
   L --> G
   classDef error fill:#f88,stroke:#800,stroke-width:2px,color:#000;
   classDef success fill:#8f8,stroke:#080,stroke-width:2px,color:#000;
   classDef start fill:#88f,stroke:#008,stroke-width:2px,color:#000;
   class A start;
   class C,E,J error;
   class K success;
```

## Error Mapping and Examples

The following table maps specific error conditions related to generator completeness to their corresponding error codes:

| Error Condition | Error Code |
|-----------------|------------|
| Unknown language in supportedLanguages | EXT_UNKNOWN_LANGUAGE |
| Missing generator mapping for block type and language | EXT_MISSING_GENERATOR_KEY |
| Duplicate block type declaration | EXT_MANIFEST_DUPLICATE_BLOCK_TYPE |
| Missing supportedLanguages property | EXT_MANIFEST_MISSING_PROPERTY |
| Empty supportedLanguages array | EXT_MANIFEST_MISSING_PROPERTY |

Some examples of valid and invalid scenarios include:

A valid example would be an extension that declares a block type `my_block` that supports the `arduino` language. 
The extension's manifest includes `arduino` in the `programmingLanguages` array and provides a code generator named `my_arduino`. 
The `my_arduino` generator includes a function that can generate code for `my_block`. This extension would pass validation.

A invalid example would be an extension that declares `my_block` supports `arduino`, but does not include `arduino` in the `programmingLanguages` array. This would result in an `EXT_UNKNOWN_LANGUAGE` error during validation.

Another invalid example would be an extension that declares `my_block` supports `arduino`, includes `arduino` in the `programmingLanguages` array with a code generator named `my_arduino`. However, `my_arduino` does not provide a generator function for `my_block`. This would result in an `EXT_MISSING_GENERATOR_KEY` error during validation.

## Resume policy

If a generator validation error is encountered, the extension will be rejected and will not be loaded. The developer must fix the generator completeness issues and resubmit the extension for validation.

## Notes

This rule is in compliance with the overall extension validation framework and is designed to ensure that all extensions provide a complete and functional code generation experience for users. By enforcing this rule, we can maintain a high standard of quality and reliability for all extensions in the Ardublock ecosystem.

For more information on extension validation and error handling, please refer to the [Extension Validation Rules](./extension-validation-rules.md) document.
