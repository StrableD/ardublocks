# Getting Started with ArduBlocks

This guide walks you through installing ArduBlocks, configuring your board, building your first sketch, and compiling/uploading to hardware.

---

## 1. Choose Your Target

ArduBlocks runs in two modes powered by **Wails v3**:

- **Desktop App**: Best for local use. Supports both compilation and USB flashing out of the box.
- **Web Server (`ardublocks-server`)**: Best for running on a local or remote host and accessing via a web browser. Compilation runs on the server; browser-side upload is planned for a future release.

---

## 2. First-Time Setup

### Desktop App

1. Download the desktop installer or binary for your OS from [GitHub Releases](https://github.com/StrableD/ardublocks/releases).
2. On Linux, ensure your user belongs to the `dialout` (or `uucp`) group for USB serial access:

   ```bash
   sudo usermod -a -G dialout $USER
   ```

   Log out and log back in for the group change to take effect.
3. Launch **ArduBlocks**.

### Web Server

1. Download the `ardublocks-server` binary for your host OS and architecture.
2. Start the server:

   ```bash
   ./ardublocks-server
   ```

   Or specify a custom host, port, and token:

   ```bash
   HOST=127.0.0.1 PORT=8080 ARDUBLOCKS_SERVER_TOKEN=your-secret-token ./ardublocks-server
   ```

3. Open the URL in a supported desktop Chromium browser (Chrome 89+, Edge 89+, Opera 75+, Brave).

---

## 3. Creating Your First Sketch (Blink)

1. **Select a Board**:
   Open **Project Settings** from the top bar and choose your target board (for example, `Arduino Uno`).
2. **Build Blocks**:
   - From **Events**, drag the `setup` and `loop` blocks into the workspace.
   - From **IO**, set your board's built-in LED pin (`HIGH`), wait using **Time** (`delay 1000 ms`), set the pin `LOW`, and wait `1000 ms`.
3. **Inspect Generated Code**:
   The right-hand **Code Editor** updates live with the generated Arduino C++ sketch.
4. **Add More Blocks (Optional)**:
   Open the **Extensions** page from the navigation bar to enable additional block packs (Servo, Wire, SPI, Stepper, etc.).

---

## 4. Compiling and Uploading

1. **Compile**:
   Click **Compile**. On first use for a board family (e.g. `arduino:avr` or `esp32:esp32`), `arduino-cli` downloads the required core and toolchain in the background, so an internet connection is required on first build.
2. **Upload (Desktop)**:
   Connect your board via USB, choose its serial port, and click **Upload**.

---

## 5. Saving and Loading Projects

Use the **Project** menu to save your workspace as a `.ab` file and reload it later. The `.ab` file stores your Blockly workspace, selected board FQBN, and language preference.

---

## Related Documentation

- [Web Server Guide](./web-server.md)
- [Frequently Asked Questions (FAQ)](../FAQ.md)
- [Troubleshooting Guide](../TROUBLESHOOTING.md)
- [Documentation Hub](../README.md)
