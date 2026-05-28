# Extension Author Guide

## Scope

Extensions currently provide:

- extension metadata
- Blockly block definitions
- toolbox category definition
- generator handlers for language base generators
- library metadata for future manager integration

Device definitions are not part of extension packages.

## Manifest

Use `manifest.json` with manifest version 1.

Required fields:

- `manifestVersion`
- `id`
- `name`
- `version`
- `license`
- `entry`
- `contributions`

Each block must have a generator function exported for each language described in the `generators` property of the `contributions`.
For more information look at the [extension manifest documentation](./extensions/extension-manifest-v1.md).

## Extension package

The extension package is constituted by an [extension manifest](#manifest), an optional package.json and the JavaScript or TypeScript files defining the extension.

The exports should happen from the entry point defined in the [manifests](extensions/extension-manifest-v1.md#required-properties) `entry` property as either default or named properties.
This means when importing the package from the `entry` point the resulting `module` or `module.default` should satisfy the type `Extension`.

To help with the writing of an extensions the `sdk` of the `features/extension` package supplies some utility functions and interfaces.
The code generator is an extended Blockly CodeGenerator meaning the generator handler get a subclass provided as argument.
For the code generation itself you can refer to [Blockly's code generation documentation](https://docs.blockly.com/guides/create-custom-blocks/code-generation/overview/).
The block definition follows the standard [Blockly block definition format](https://docs.blockly.com/guides/create-custom-blocks/define/json-and-js/), the toolbox definition follows the standard [Blockly toolbox category definition format](https://docs.blockly.com/guides/configure/toolboxes/category/).

## Generator Backbone Contract

The app owns base generators (for now: `arduino`).

Your extension contributes `forBlock` handlers.
The runtime registers handlers in the shape:

```ts
{
    my_block: (block, generator) => '...';
}
```

The handler key must exactly match block's `type` that is exported.

## Folder Placement

- First-party: `src/extensions/first-party/<extension-id>/manifest.json`
- Third-party: `~/.ardublocks/extensions/<extension-id>/manifest.json` (`~` is the user folder).

## Validation Failures

Validation is fail-closed.
Invalid manifests are skipped with backend warnings.
Invalid extensions are also skipped with backend warnings.
