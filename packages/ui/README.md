# ArduBlocks GUI Frontend

The frontend visual programming interface for ArduBlocks, built with **Svelte 5**, **SvelteKit**, **Blockly**, **Tailwind CSS v4**, **Bits UI / shadcn-svelte**, and **Paraglide JS**.

## Architecture and Overview

The ArduBlocks GUI is structured around a centralized controller layer (`BlockGui` facade) that coordinates:

- **Blockly Visual Canvas**: Custom Blockly workspace using the Zelos renderer, with customized light and dark theme palettes.
- **Real-Time Code Generation**: Continuous synchronization from visual blocks to C++/Arduino source code using CodeMirror syntax highlighting.
- **Hardware Integration**: Target board detection, FQBN selection, and serial port connection management via Wails v3 backend bindings or WebUSB / WebSerial.
- **Extension Management**: Dynamic loading, activation, and dependency installation for builtin and custom extensions.
- **Internationalization (i18n)**: Multi-language support (English, German) powered by Paraglide JS.

## Directory Structure

```text
packages/ui/
├── messages/               # Localization translation dictionaries (en.json, de.json)
└── src/
    ├── app.d.ts            # Global SvelteKit ambient type definitions
    ├── app.html            # Main HTML document template
    ├── lib/
    │   ├── components/     # UI and application components
    │   │   ├── code/       # CodeMirror editor and compilation/upload buttons
    │   │   ├── extensions/ # Extension cards and extension type definitions
    │   │   ├── hardware/   # Target device and serial port selectors
    │   │   ├── project/    # Project settings, new project dialog, file dropdown
    │   │   ├── settings/   # Settings sheet, theme switch, language selector
    │   │   └── ui/         # Reusable Bits UI / shadcn primitive components
    │   ├── controller/     # Frontend controller layer & Blockly themes
    │   │   ├── ArduinoController.ts   # Arduino CLI compile, flash, and serial actions
    │   │   ├── BlockGui.ts            # Main GUI facade singleton
    │   │   ├── CodeController.ts      # Reactive code generation & language switching
    │   │   ├── DeviceController.ts    # Board matching & device querying
    │   │   ├── EventBus.ts            # Decoupled event emitter
    │   │   ├── ExtensionController.ts # Extension lifecycle & toolbox integration
    │   │   ├── WorkspaceController.ts # Blockly SVG lifecycle & serialization
    │   │   ├── theme.ts               # Custom Zelos-based light/dark Blockly themes
    │   │   └── types.ts               # Controller types & callbacks
    │   ├── stores/         # Svelte stores (projectTitle, selectedDevice, etc.)
    │   ├── settings.svelte.ts # Persistent application settings backed by localStorage
    │   └── utils.ts        # Tailwind class merging (cn) and type helpers
    └── routes/
        ├── +layout.svelte  # Root app shell, navigation, BlockGui bootstrap
        ├── +page.svelte    # Primary visual workspace, code editor & serial monitor
        └── extensions/     # Extensions gallery & manager page
```

## Development

Run the frontend development server standalone:

```sh
npm --workspace @ardublocks/ui run dev
```

Or start both frontend and backend together from the repository root using `wails3 task`:

```sh
# For Wails desktop target
wails3 task dev:desktop

# For Web server target
wails3 task dev:web
```

## Building

To build the static frontend bundle:

```sh
npm run build --workspace @ardublocks/ui
```

The production output is generated using `@sveltejs/adapter-static` for embedding in both the Wails desktop application and the standalone web server.
