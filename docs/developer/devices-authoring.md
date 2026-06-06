# Device Author Guide

## Scope

Devices are authored as standalone definitions and loaded by the backend device catalog.

## Definition Layout

A device must be stored as:

`<root>/<vendor>/<family>/<board>/definition.json`

The folder path maps to FQBN using `:` separators.

Example:

`arduino/avr/uno/definition.json` => `arduino:avr:uno`

## Definition Rules

1. `definition.json` must deserialize to `DeviceData` from `src/contracts/types/Devices.ts` (see [Device definition schema](devices/schema.json)).
2. `fqbn` in file content must match the derived path FQBN.
3. Invalid definitions are skipped and logged.

## Roots

- Built-in: `src/devices/builtin`
- First-party: `src/devices/first-party`
- Third-party: `~/.ardublocks/devices`
