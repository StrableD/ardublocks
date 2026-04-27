# Extension Author Guide

## Scope

Extensions currently provide:
- block metadata
- Blockly block definitions
- generator handlers for language base generators
- library metadata for future manager integration

Device definitions are not part of extension packages in the current architecture.

## Manifest

Use `manifest.json` with manifest version 1.

Required fields:
- `manifestVersion`
- `id`
- `name`
- `version`
- `license`
- `blocks`
- `programmingLanguages`

Each block must declare `supportedLanguages` and each language must exist in `programmingLanguages`.

## Generator Backbone Contract

The app owns base generators (for now: `arduino`).

Your extension contributes `forBlock` handlers.
The runtime registers handlers in the shape:

```ts
{
  my_block: (block, generator) => "..."
}
```

The handler key must exactly match block `type`.

## Folder Placement

- First-party: `src/features/extensions/first-party/<extension-id>/manifest.json`
- Third-party: `~/.ardublocks/extensions/<extension-id>/manifest.json`

## Validation Failures

Validation is fail-closed. Invalid manifests are skipped with backend warnings.
