# Getting Started

## Select Runtime

- Web: run frontend and backend server.
- Desktop: run Electron target.

## Basic Workflow

1. Pick a board profile.
2. Pick a language (currently only Arduino is supported).
3. Build your program with blocks.
4. Compile the generated code and fix any errors.
5. Upload to board.
6. Open serial monitor for runtime output.

## Extension and Device Folders

Advanced users can add custom content through filesystem folders:

- Extensions: `~/.ardublocks/extensions`
- Devices: `~/.ardublocks/devices`

Invalid packages are skipped and logged.
