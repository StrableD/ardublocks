# ArduBlocks

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Node.js CI](https://img.shields.io/badge/Node.js-20%2B-brightgreen.svg)](https://nodejs.org/)

**ArduBlocks** is an open-source visual block-based programming environment for Arduino development, primarily designed for beginners, educators, students, and makers.

---

## 📖 Description

If you have always looked for an intuitive way to program Arduino microcontrollers without getting bogged down by C++ syntax, ArduBlocks bridges this gap. It provides a user-friendly, drag-and-drop block interface that generates clean Arduino C++ in real-time, compiles and verifies sketches using `arduino-cli`, and flashes them directly to connected hardware.

---

## ✨ Features

- 🧩 **Visual Block Editor**: Intuitive drag-and-drop programming interface built on Google Blockly.
- 🔌 **Hardware Support**: Out-of-the-box support for standard AVR boards (Uno, Nano) and extensible architecture for custom microcontrollers (ESP32, ESP8266, RP2040).
- 🖥️ **Cross-Platform**: Available as an Electron desktop application (offline support) and a Web application (Web Serial API & WebUSB).
- ⚡ **Real-Time Code Preview**: Live generated Arduino C++ code updates instantaneously alongside visual blocks in Monaco Editor.
- 📊 **Integrated Serial Monitor**: Direct serial communication for logging, debugging, and bidirectional data transmission.
- 📦 **Extensible Ecosystem**: Robust manifest-based extension system for custom block packs, third-party libraries, and language code generators.
- 🛠️ **Automated Toolchain**: Integrated backend compilation pipeline powered by `arduino-cli`.

---

## 🚀 Installation & Quick Start

### Prerequisites

- **Node.js**: `v20.x` or later
- **npm**: `v10.x` or later
- **Git**
- **Linux Users**: Ensure your user account is in the `dialout` (or `uucp`) group to access serial ports:
  ```bash
  sudo usermod -a -G dialout $USER
  ```
  *(Log out and log back in for changes to take effect.)*

### Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/StrableD/ardublocks.git
   cd ardublocks
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
   *(The `postinstall` script automatically fetches the platform `arduino-cli` binary and compiles Protobuf client bindings).*

3. **Build targets**:
   ```bash
   npm run build
   ```

### Running the Application

- **Desktop Application (Electron)**:
  ```bash
  npm run start:electron
  ```
- **Web Application** (Frontend + Backend concurrently):
  ```bash
  npm run start:web
  ```
  Access the web interface at `http://localhost:8080` (or `http://localhost:5173`).

- **Backend Compiler Service Only**:
  ```bash
  npm run start:web:backend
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
├── .github/                 # Issue templates, PR template, CI, and community health files
├── docs/                    # User guides, developer guides, and API documentation
│   ├── api/                 # Backend RPC/IPC link API documentation
│   ├── developer/           # Guides for extension and device developers
│   └── user/                # User getting started guide, FAQ, troubleshooting
├── scripts/                 # Setup, toolchain fetch, and asset synchronization scripts
├── src/
│   ├── contracts/           # Shared TypeScript interfaces, types, and schemas
│   ├── devices/             # Device definitions (builtin and first-party)
│   ├── extensions/          # Block and generator extensions (builtin and first-party)
│   ├── features/            # Feature modules (arduino-cli, devices, extensions, link, logging)
│   ├── media/               # Media assets and icons
│   └── platform/            # Platform implementations (backend server, frontend gui)
└── tests/                   # Jest unit and integration tests
```

---

## 📚 Documentation

- [Documentation Hub](docs/README.md)
- [Codebase Structure](STRUCTURE.md)
- [System Architecture Guide](docs/developer/architecture.md)
- [Getting Started Guide](docs/user/getting-started.md)
- [Frequently Asked Questions (FAQ)](docs/FAQ.md)
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md)
- [Developer Contributing Guide](docs/developer/CONTRIBUTING.md)
- [Extension Author Guide](docs/developer/extensions-authoring.md)
- [Extension Manifest v1 Reference](docs/developer/extensions/extension-manifest-v1.md)
- [Extension Activation Lifecycle](docs/developer/extensions/activation-lifecycle.md)
- [Device Author Guide](docs/developer/devices-authoring.md)
- [API Overview](docs/api/README.md)
- [API Endpoints Reference](docs/api/api-endpoints.md)

---

## 🤝 Contributing

Contributions of all kinds are welcome! Please read the [Contributing Guidelines](.github/CONTRIBUTING.md) and [Developer Guide](docs/developer/contributing.md) for details on our code style, TSDoc docstrings, linting, testing, and pull request procedures.

---

## 📄 License

This project is licensed under the **Apache License 2.0**. See the [LICENSE](LICENSE) file for complete details.

---

## 💬 Community & Support

- [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions) — Ask questions, share ideas, and showcase projects.
- [Bug Reports](https://github.com/StrableD/ardublocks/issues/new?template=bug_report.md) — Report bugs, crashes, or regressions.
- [Feature Requests](https://github.com/StrableD/ardublocks/issues/new?template=feature_request.md) — Propose new features or block additions.
- [Support Guidelines](.github/SUPPORT.md) — Community support resources.
