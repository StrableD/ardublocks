# Getting Started with Ardublocks

Ardublocks is a visual block-based programming environment for Arduino development. It translates visual blocks into clean Arduino C++ code in real-time, compiles sketches using `arduino-cli`, and uploads them directly to connected hardware boards.

---

## System Requirements & Prerequisites

- **Node.js**: Version 20.x or higher
- **npm**: Version 10.x or higher
- **Operating System**: Linux, macOS, or Windows
- **Hardware Access (Linux users)**:
  To upload sketches or communicate via the Serial Monitor on Linux, your user account must have permissions to access serial ports (usually in the `dialout` or `uucp` group):
  ```bash
  sudo usermod -a -G dialout $USER
  ```
  *(Log out and log back in for changes to take effect).*

---

## Starting the Application

Ardublocks can be run in two modes:

### 1. Desktop Application (Electron)

The desktop version runs as a native application with direct local hardware access:

```bash
npm run start:electron
```

### 2. Web Application (Browser + Backend Service)

The web version runs the Svelte/React web interface connected to a local backend compiler service:

```bash
npm run start:web
```

Once started, open your browser and navigate to:
- Frontend GUI: `http://localhost:8080`
- Backend API Server: `http://localhost:3000` (or configured API port)

---

## Basic Workflow

1. **Select a Target Board**:
   Choose your Arduino board model (e.g., Arduino Uno, Arduino Mega 2560, Arduino Nano, ESP32) from the device selector.

2. **Select Target Language**:
   Choose the target programming language (currently, standard Arduino C++ is supported).

3. **Assemble Blocks**:
   Drag and drop blocks from the category toolbox (Control, Logic, Math, Text, Variables, IO, Time, Serial, and custom Extensions) onto the Blockly workspace.

4. **Inspect Generated Code**:
   Watch the generated Arduino C++ code update live in the integrated code editor panel.

5. **Compile Code**:
   Click **Compile** to verify and build your sketch using the underlying `arduino-cli` toolchain. Any compilation warnings or syntax issues will be reported in the console.

6. **Connect and Upload**:
   Plug your board into a USB port, select the corresponding serial port in the device selector, and click **Upload** to flash the compiled binary onto the microcontroller.

7. **Serial Monitor**:
   Open the built-in Serial Monitor, configure the baud rate (e.g., 9600 or 115200 baud), and monitor serial output or send input to your running sketch.

---

## Custom Extensions and Device Profiles

Ardublocks supports extending available blocks and board definitions via custom packages:

- **Custom Extensions Directory**: `~/.ardublocks/extensions`
- **Custom Devices Directory**: `~/.ardublocks/devices`

### Package Validation & Security
- Invalid packages are automatically skipped and logged with descriptive warnings.
- Third-party packages run with the permissions of your environment. Always review third-party code and manifests before placing them into your extensions directory.
- For authoring custom extensions, see the [Extension Author Guide](../developer/extensions-authoring.md).
- For authoring custom device definitions, see the [Device Author Guide](../developer/devices-authoring.md).

---

## Troubleshooting

- **Serial Port Not Detected / Permission Denied**:
  - On Linux, ensure your user is in the `dialout` or `uucp` group (`groups $USER`).
  - Ensure no other serial monitor (such as Arduino IDE Serial Monitor or screen/minicom) is currently holding the serial port open.
  - Reconnect the USB cable or click the refresh button in the device selector.
- **Compilation Fails**:
  - Check the output console for specific error messages from `arduino-cli`.
  - Ensure any required libraries are included or installed for the selected board profile.

