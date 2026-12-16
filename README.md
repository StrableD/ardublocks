# ArduBlocks

[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-brightgreen.svg)](https://opensource.org/licenses/MPL-2.0)
[![Extensions: MIT](https://img.shields.io/badge/Extensions%20%26%20Devices-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Binary: GPL-3.0](https://img.shields.io/badge/Binary-GPL--3.0-orange.svg)](COPYING)
[![Test & Coverage](https://github.com/StrableD/ardublocks/actions/workflows/test.yml/badge.svg)](https://github.com/StrableD/ardublocks/actions/workflows/test.yml)
[![Release](https://img.shields.io/github/v/release/StrableD/ardublocks?include_prereleases)](https://github.com/StrableD/ardublocks/releases)
[![Go](https://img.shields.io/badge/Go-1.26%2B-00ADD8.svg)](https://go.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-brightgreen.svg)](https://nodejs.org/)

**ArduBlocks** is an open-source visual block-based programming environment for Arduino development, primarily designed for beginners, educators, students, and makers.

---

## 📖 Description

If you have always looked for an intuitive way to program Arduino microcontrollers without getting bogged down by C++ syntax, ArduBlocks bridges this gap. It provides a user-friendly, drag-and-drop block interface that generates clean Arduino C++ in real-time, compiles and verifies sketches using `arduino-cli`, and flashes them directly to connected hardware.

---

## ✨ Features

- 🧩 **Visual Block Editor**: Intuitive drag-and-drop programming interface built on Google Blockly.
- 🔌 **Hardware Support**: Out-of-the-box support for standard AVR boards (Uno, Nano) and extensible architecture for custom microcontrollers (ESP32, ESP8266, RP2040).
- 🖥️ **Cross-Platform**: Available as a native desktop application powered by **Wails v3** and a web application server.
- ⚡ **Real-Time Code Preview**: Live generated Arduino C++ code updates instantaneously alongside visual blocks in CodeMirror.
- 📊 **Integrated Serial Monitor**: Direct serial communication for logging, debugging, and bidirectional data transmission.
- 📦 **Extensible Ecosystem**: Robust manifest-based extension system for custom block packs, third-party libraries, and language code generators.
- 🛠️ **Automated Toolchain**: Integrated backend compilation pipeline powered by `arduino-cli`.

---

## 🚀 Installation & Quick Start

### Prerequisites

- **Go**: `1.26` or later
- **Node.js**: `v20.x` or later
- **npm**: `v10.x` or later
- **Task**: [Taskfile runner](https://taskfile.dev/) (`go install github.com/go-task/task/v3/cmd/task@latest` or package manager)
- **Linux Users**: Ensure your user account is in the `dialout` (or `uucp`) group to access serial ports:

    ```bash
    sudo usermod -a -G dialout $USER
    ```

    _(Log out and log back in for changes to take effect.)_

### Setup

1. **Clone the repository**:

    ```bash
    git clone https://github.com/StrableD/ardublocks.git
    cd ardublocks
    ```
2. **Install dependencies**:

    ```bash
    npm install
    task bundle:assets
    ```

### Running the Application

- **Desktop Application (Wails Dev Mode with Hot Reload)**:

    ```bash
    task dev:desktop
    ```
- **Desktop Application (Native Build)**:

    ```bash
    task build:desktop
    ```
- **Web Application Server (Live Development)**:

    ```bash
    task dev:web
    ```
- **Run Tests**:

    ```bash
    task test:unit
    task test:integration
    task test:coverage:backend
    task test:ci
    ```

---

## 🧭 Basic Workflow

1. **Select Board**: Choose your target Arduino board from the device dropdown.
2. **Assemble Blocks**: Drag and drop blocks from the category toolbox (Control, Logic, Math, IO, Time, Serial, etc.).
3. **Inspect Code**: Review generated C++ code live in the code editor panel.
4. **Compile**: Click **Compile** to verify and build the sketch with `arduino-cli`.
5. **Upload**: Connect your board via USB, choose the serial port, and click **Upload**.
6. **Monitor**: Open the **Serial Monitor** to view runtime logs and transmit serial data.

For a step-by-step walkthrough, see the [Getting Started Guide](docs/user/getting-started.md).

---

## 📁 Project Structure

```text
ardublocks/
├── apps/
│   ├── ardublocks/          # Wails v3 desktop & server application entrypoint
│   └── playground/          # Svelte UI test playground
├── devices/                 # Microcontroller definitions (AVR, ESP32, ESP8266)
├── docs/                    # User guides, developer guides, and Wails API docs
├── extensions/              # Modular block packs (builtin & first-party)
├── packages/
│   ├── arduino-cli/         # Arduino CLI Go service & client
│   ├── core/                # Core application engine & middleware
│   ├── devices/             # Device catalog service & models
│   ├── extensions/          # Extension bundling service & registry
│   ├── logging/             # Structured logging service & client
│   └── ui/                  # Svelte 5 GUI, Blockly workspace, and components
└── tests/                   # Shared test harnesses and integration test suite
```

---

## 📚 Documentation

- [Documentation Hub](docs/README.md)
- [Codebase Structure](STRUCTURE.md)
- [System Architecture Guide](docs/developer/architecture.md)
- [Getting Started Guide](docs/user/getting-started.md)
- [Frequently Asked Questions (FAQ)](docs/FAQ.md)
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md)
- [Contributing Guidelines](.github/CONTRIBUTING.md)
- [Extension Author Guide](docs/developer/extensions-authoring.md)
- [Extension Manifest v1 Reference](docs/developer/extensions/extension-manifest-v1.md)
- [Extension Activation Lifecycle](docs/developer/extensions/activation-lifecycle.md)
- [Device Author Guide](docs/developer/devices-authoring.md)
- [API Overview](docs/api/README.md)
- [API Endpoints Reference](docs/api/api-endpoints.md)

---

## 🤝 Contributing

Contributions of all kinds are welcome! Please read the [Contributing Guidelines](.github/CONTRIBUTING.md) for details on our code style, TSDoc docstrings, linting, testing, and pull request procedures.

---

## 📄 License

- **Core Source (`apps/`, `packages/`)**: Licensed under the **Mozilla Public License 2.0 (MPL-2.0)**. See [LICENSE](LICENSE).
- **Extensions & Devices (`extensions/`, `devices/`)**: Licensed under the **MIT License**.
- **Compiled Binaries**: Because compiled binaries embed `arduino-cli` (GPL-3.0), distributed binaries as a whole are licensed under the **GNU General Public License v3.0 (GPL-3.0)**. See [COPYING](COPYING) and [NOTICE](NOTICE).

---

## 💬 Community & Support

- [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions) — Ask questions, share ideas, and showcase projects.
- [Bug Reports](https://github.com/StrableD/ardublocks/issues/new?template=bug_report.md) — Report bugs, crashes, or regressions.
- [Feature Requests](https://github.com/StrableD/ardublocks/issues/new?template=feature_request.md) — Propose new features or block additions.
- [Support Guidelines](.github/SUPPORT.md) — Community support resources.
