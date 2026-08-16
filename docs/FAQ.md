# Frequently Asked Questions (FAQ)

## General Questions

### What is ArduBlocks?
ArduBlocks is an open-source, visual block-based programming environment for Arduino development. It is built on Google Blockly and designed for beginners, students, makers, and educators who want to program Arduino microcontrollers intuitively without writing raw C++ code manually.

### What platforms does ArduBlocks support?
ArduBlocks supports two primary runtime environments:
1. **Desktop Application**: Built with Electron for Windows, macOS, and Linux. It packages the `arduino-cli` binary and communicates directly with microcontrollers over native serial ports.
2. **Web Application**: Accessible via modern web browsers (Chrome, Edge, Opera) that support the [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) and [WebUSB API](https://developer.mozilla.org/en-US/docs/Web/API/WebUSB_API). The web client communicates with a backend compilation server or connects directly to hardware in the browser.

---

## Hardware & Board Support

### What Arduino boards are supported?
ArduBlocks natively supports standard AVR boards, including:
- Arduino Uno (Rev 3)
- Arduino Nano (ATmega328P)

Support for additional architectures (e.g., Mega, ESP32, ESP8266, RP2040) can be added via first-party and third-party device definitions. See the [Device Author Guide](./developer/devices-authoring.md) for instructions on defining new boards.

### Can I use third-party Arduino libraries?
Yes. Extensions can specify required library dependencies in their `manifest.json`. The backend package manager automatically installs these libraries using `arduino-cli`.

---

## Browser & Environment Requirements

### Why does the Web version only work in Chrome/Edge/Opera?
Direct hardware communication from a web browser requires the **Web Serial API** and **WebUSB API**. Currently, Chromium-based browsers (Google Chrome, Microsoft Edge, Opera, Brave) provide native support for these APIs. Firefox and Safari do not support Web Serial out of the box.

### Can I use ArduBlocks offline?
Yes! The desktop Electron version works completely offline once installed. It contains all built-in core blocks, generators, board definitions, and the bundled `arduino-cli` executable.

---

## Extensions & Custom Blocks

### Where are custom extensions stored?
- Built-in extensions: `src/extensions/builtin/`
- First-party extensions: `src/extensions/first-party/`
- User third-party extensions: `~/.ardublocks/extensions/`

### How do I build my own extension?
Refer to the [Extension Author Guide](./developer/extensions-authoring.md) and [Extension Manifest v1](./developer/extensions/extension-manifest-v1.md) documentation for complete specifications and examples.

---

## Still Need Help?

- Check the [Troubleshooting Guide](./TROUBLESHOOTING.md).
- Join discussions or ask questions in [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions).
- Submit a bug report in [GitHub Issues](https://github.com/StrableD/ardublocks/issues).
