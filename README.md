# ArduBlocks

[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-brightgreen.svg)](LICENSE)
[![Extensions: MIT](https://img.shields.io/badge/Extensions%20%26%20Devices-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Binary: GPL-3.0](https://img.shields.io/badge/Binary-GPL--3.0-orange.svg)](COPYING)
[![Test & Coverage](https://github.com/StrableD/ardublocks/actions/workflows/test.yml/badge.svg)](https://github.com/StrableD/ardublocks/actions/workflows/test.yml)
[![Release](https://img.shields.io/github/v/release/StrableD/ardublocks?include_prereleases)](https://github.com/StrableD/ardublocks/releases)
[![Go](https://img.shields.io/badge/Go-1.27%2B-00ADD8.svg)](https://go.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-brightgreen.svg)](https://nodejs.org/)

**ArduBlocks** is an open-source visual block-based programming environment for Arduino development, designed for beginners, educators, students, and makers.

---

## Overview

ArduBlocks provides a drag-and-drop block interface built on Google Blockly that generates Arduino C++ in real time, compiles sketches using `arduino-cli`, and flashes them to connected hardware.

### One Codebase, Two Targets (Powered by Wails v3)

Both the desktop application and the web server are built from the same **Wails v3** Go backend and **Svelte 5** frontend:

- **Desktop Application**: Packages the UI inside a native OS WebView window with direct Go service bindings. Compilation, flashing, and hardware access run natively on your machine.
- **Web Server (`-tags server`)**: Compiles the exact same backend and UI into a standalone headless HTTP/WebSocket binary (`ardublocks-server`). Sketch compilation runs on the server host via `arduino-cli`, while browser-side hardware access uses Web APIs.

---

## Feature Availability (Alpha)

| Feature                                 | Desktop (Wails)       | Web / Server          | Notes                                                                                                                      |
| :-------------------------------------- | :-------------------- | :-------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| Visual Blockly Editor & Built-in Blocks | Available             | Available             | Events, Logic, Loops, Math, Text, Lists, Procedures, Variables, IO, Print, Serial, Servo, SPI, Stepper, Stream, Time, Wire |
| Live Arduino C++ Preview (CodeMirror)   | Available (Read-only) | Available (Read-only) | Editable mode and code folding planned                                                                                     |
| Board Selection (AVR, ESP32, ESP8266)   | Available             | Available             | Device descriptions, images, and initial picker planned                                                                    |
| Project Save / Load (`.ab`)             | Available             | Available             | Save and restore Blockly workspace and board config                                                                        |
| Sketch Compilation (`arduino-cli`)      | Available             | Available             | Requires internet on first core/library download                                                                           |
| Sketch Upload / Flashing                | Available             | Planned               | WebSerial/WebUSB upload is not yet implemented                                                                             |
| Serial Monitor                          | Planned               | Planned               | UI component present; live wiring in progress                                                                              |
| Localization (i18n)                     | Partial (`en`, `de`)  | Partial (`en`, `de`)  | Additional languages and community translation planned                                                                     |

---

## Installation

### Prebuilt Releases (Recommended for End Users)

Download the latest release archive or installer for your platform from [GitHub Releases](https://github.com/StrableD/ardublocks/releases):

- **Desktop**:
    - **Linux (`x86_64`)**: `.AppImage`, `.deb`, `.rpm`, `.pkg.tar.zst`, and standalone `ardublocks-linux-x86_64` binary
    - **Windows (`x86_64`)**: NSIS installer (`ardublocks-windows-x86_64-setup.exe`) and standalone `.exe`
    - **macOS (`arm64`)**: `.dmg`, `.app.zip`, and standalone `ardublocks-macos-arm64` binary
- **Web Server**:
    - Standalone `ardublocks-server` binaries for Linux (`amd64`, `arm64`, `armv7`, `386`), Windows (`amd64`), and macOS (`amd64`, `arm64`), plus `server-setup.sh` for Linux systemd deployment.
- **Verification & Legal**:
    - Every release includes `SHA256SUMS.txt`, `LICENSE`, `COPYING`, and `NOTICE`.

> **Alpha Notice:** Desktop binaries are currently unsigned. On macOS or Windows, you may need to allow the application explicitly in Gatekeeper or SmartScreen.

### Linux Serial Port Permissions

The `.deb`, `.rpm`, and `.pkg.tar.zst` packages install udev rules for automatic USB serial access on desktop Linux. If you use the AppImage, standalone binary, or a headless system, add your user account to the `dialout` (or `uucp`) group and log out and back in:

```bash
sudo usermod -a -G dialout $USER
```

---

## Quick Start

### Desktop App

1. Install and launch ArduBlocks.
2. Open **Project Settings** and select your target board (e.g., Arduino Uno).
3. Assemble blocks in the workspace and inspect the generated C++ on the right.
4. Connect your board via USB, select the serial port, and click **Compile** or **Upload**.

### Web Server

1. Start the server binary:

    ```bash
    ./ardublocks-server
    ```

    By default, it binds to `127.0.0.1:8080` and generates an authentication token logged at startup. You can configure `HOST`, `PORT`, and `ARDUBLOCKS_SERVER_TOKEN` via environment variables (see [Server Mode Documentation](docs/api/README.md#server-mode-headless--web-deployment)).

2. Open the printed URL in a supported browser.

> **Browser Support & HTTPS:** Web hardware access checks for `navigator.serial` and `navigator.usb` in a **Secure Context** (`http://localhost`, `http://127.0.0.1`, or `https://`). Currently this requires a Chromium-based desktop browser (Chrome 89+, Edge 89+, Opera 75+, Brave). If you expose the server beyond localhost (`HOST=0.0.0.0`), place it behind an HTTPS reverse proxy.

For a full walkthrough and troubleshooting tips, see the [Getting Started Guide](docs/user/getting-started.md), [FAQ](docs/FAQ.md), and [Troubleshooting Guide](docs/TROUBLESHOOTING.md).

---

## Building from Source

### Prerequisites

- **Go**: `1.27` or later
- **Node.js**: `v20.x` or later (with `npm` `v10.x` or later)
- **Wails v3 CLI (`wails3`)**: Required to execute project tasks (standalone `task` is not supported):

    ```bash
    go install github.com/wailsapp/wails/v3/cmd/wails3@v3.1.0
    ```

### Build Commands

```bash
git clone https://github.com/StrableD/ardublocks.git
cd ardublocks

# Build native desktop binary
wails3 task build:desktop

# Build standalone headless web server binary
wails3 task build:web
```

_(Note: `wails3 task build:desktop` and `build:web` automatically install npm dependencies and bundle embedded assets.)_

For development mode, test suites, linting, and contribution guidelines, see the [Contributing Guidelines](.github/CONTRIBUTING.md).

---

## Documentation

- [Getting Started Guide](docs/user/getting-started.md) — End-user walkthrough for Desktop and Web Server
- [FAQ](docs/FAQ.md) — Frequently asked questions
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md) — Serial permissions, sandbox, and browser notes
- [Documentation Hub](docs/README.md) — Full documentation index and command reference
- [Architecture Guide](docs/developer/architecture.md) — Wails v3 unified targets and tri-domain design
- [Wails Service Bindings & Server Mode](docs/api/README.md) — Backend services and server configuration
- [Extension Authoring Guide](docs/developer/extensions-authoring.md) — Creating block packs ([Schema](docs/developer/extensions/schema.json))
- [Device Authoring Guide](docs/developer/devices-authoring.md) — Adding board definitions ([Schema](docs/developer/devices/schema.json))

---

## Contributing

Contributions of all kinds are welcome. Please read the [Contributing Guidelines](.github/CONTRIBUTING.md) and [Code of Conduct](.github/CODE_OF_CONDUCT.md).

---

## License

- **Core Source (`apps/`, `packages/`)**: Licensed under the **Mozilla Public License 2.0 (MPL-2.0)**. See [LICENSE](LICENSE).
- **Extensions & Devices (`extensions/`, `devices/`)**: Licensed under the **MIT License**.
- **Compiled Binaries**: Because compiled binaries embed `arduino-cli` (GPL-3.0), distributed binaries as a whole are licensed under the **GNU General Public License v3.0 (GPL-3.0)**. See [COPYING](COPYING) and [NOTICE](NOTICE).

---

## Community and Support

- [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions) — Questions, ideas, and project showcases
- [Bug Reports](https://github.com/StrableD/ardublocks/issues/new?template=bug_report.yml) — Report bugs, crashes, or regressions
- [Feature Requests](https://github.com/StrableD/ardublocks/issues/new?template=feature_request.yml) — Propose new features or blocks
- [Support Guidelines](.github/SUPPORT.md) — Community support channels
- [Security Policy](.github/SECURITY.md) — Responsible vulnerability disclosure
