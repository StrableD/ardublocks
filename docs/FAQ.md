# Frequently Asked Questions (FAQ)

## General

### What is ArduBlocks?

ArduBlocks is an open-source, visual block-based programming environment for Arduino development built on Google Blockly, Svelte 5, and Wails v3. It lets beginners, students, makers, and educators build Arduino sketches visually without writing raw C++ manually.

### What platforms does ArduBlocks support?

ArduBlocks compiles from one unified Wails v3 codebase into two targets:

1. **Desktop Application**: Native desktop app for Windows, macOS, and Linux. It bundles `arduino-cli` and communicates directly with microcontrollers over native serial ports.
2. **Web Server (`ardublocks-server`)**: Headless HTTP/WebSocket server (`-tags server`). Compilation runs on the server host via `arduino-cli`, and browser-side serial access uses the [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API).

---

## Hardware and Board Support

### What Arduino boards are supported?

ArduBlocks includes built-in definitions for AVR (such as Arduino Uno, Nano, Mega, Leonardo), SAMD (Nano 33 IoT), ESP32, and ESP8266 boards.

Additional boards can be added through device definitions. See the [Device Authoring Guide](./developer/devices-authoring.md).

### Can I use third-party Arduino libraries?

Yes. Extensions can declare required library dependencies in their `manifest.json`. When an extension is activated, ArduBlocks installs the required libraries via `arduino-cli`.

---

## Browser and Environment Requirements

### Which browsers are supported in Web Server mode?

Direct hardware communication from the browser requires the **Web Serial API** (`navigator.serial`) in a **Secure Context** (`https://`, `http://localhost`, or `http://127.0.0.1`):

- **Supported**: Chromium-based desktop browsers (Google Chrome 89+, Microsoft Edge 89+, Opera 75+, Brave) and Firefox 151+ Desktop (once WebUSB gating is removed).
- **Not supported**: Safari (macOS and iOS) and mobile browsers.

*(Note: Sketch upload/flashing in Web Server mode is not yet implemented; use the Desktop app for flashing hardware.)*

### Can I use ArduBlocks offline?

Yes. Once the required Arduino platform cores and libraries have been downloaded on first use, the Desktop application works completely offline.

---

## Extensions and Custom Blocks

### Where are extensions stored?

- Built-in extensions: `extensions/builtin/`
- First-party extensions: `extensions/first-party/`

### How do I build my own extension?

See the [Extension Authoring Guide](./developer/extensions-authoring.md) and [Extension Manifest v1](./developer/extensions/extension-manifest-v1.md).

---

## Related Documentation

- [Getting Started Guide](./user/getting-started.md)
- [Web Server Guide](./user/web-server.md)
- [Troubleshooting Guide](./TROUBLESHOOTING.md)
- [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions)
