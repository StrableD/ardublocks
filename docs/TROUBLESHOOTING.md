# Troubleshooting Guide

Solutions to common issues when installing or running ArduBlocks.

---

## Contents

- [Linux Serial Port Permission Denied (`dialout`)](#linux-serial-port-permission-denied-dialout)
- [Ubuntu 24.04+: WebKitGTK Bubblewrap Sandbox Warning](#ubuntu-2404-webkitgtk-bubblewrap-sandbox-warning)
- [macOS / Windows: Unsigned Binary Warnings](#macos--windows-unsigned-binary-warnings)
- [Web Browser Serial Port Not Detected](#web-browser-serial-port-not-detected)
- [Board Compilation Fails](#board-compilation-fails)
- [Upload Errors (AVRDUDE / Timeout)](#upload-errors-avrdude--timeout)
- [Getting Additional Support](#getting-additional-support)

---

## Linux Serial Port Permission Denied (`dialout`)

### Symptom

Board detection or upload fails with `Permission denied: '/dev/ttyUSB0'` or `'/dev/ttyACM0'`.

### Solution

The `.deb`, `.rpm`, and `.pkg.tar.zst` packages install udev rules for automatic USB serial access on desktop Linux. If you use the AppImage, standalone binary, or a headless system:

1. Add your user account to the `dialout` group (or `uucp` on Arch-based distributions):

   ```bash
   # Debian / Ubuntu / Fedora / Mint
   sudo usermod -a -G dialout $USER

   # Arch Linux / Manjaro
   sudo usermod -a -G uucp $USER
   ```

2. Log out of your session and log back in (or reboot) for group changes to apply.
3. Confirm with `groups` that `dialout` (or `uucp`) is listed.

---

## Ubuntu 24.04+: WebKitGTK Bubblewrap Sandbox Warning

### Symptom

On Ubuntu 24.04+ with AppArmor user-namespace restrictions, WebKitGTK's `bwrap` sandbox may fail to start.

### Behavior & Workaround

ArduBlocks automatically detects this condition, logs a warning, and falls back to `WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1` so the desktop window can still open. If you want sandboxing active, configure an AppArmor profile allowing unprivileged user namespaces for the ArduBlocks binary.

---

## macOS / Windows: Unsigned Binary Warnings

Alpha desktop releases are not yet code-signed:

- **macOS**: If Gatekeeper blocks `ardublocks.app`, right-click the app and choose **Open**.
- **Windows**: If SmartScreen warns about an unknown publisher, click **More info** and then **Run anyway**.

---

## Web Browser Serial Port Not Detected

### Symptom

In Web Server mode, the browser shows an unsupported-browser warning or cannot list serial ports.

### Solutions

1. **Use a supported desktop browser**: Chrome 89+, Edge 89+, Opera 75+, Brave (or Firefox 151+ Desktop when WebUSB gating is disabled). Safari and mobile browsers are not supported.
2. **Use a Secure Context**: Browsers only expose Web Serial on `https://`, `http://localhost`, or `http://127.0.0.1`. If you access `ardublocks-server` over a LAN IP or hostname, put it behind an HTTPS reverse proxy.
3. **Check USB cable and drivers**: Ensure you use a data-capable USB cable and have CH340/CP2102/FTDI drivers installed on Windows if using third-party boards.

---

## Board Compilation Fails

### Solutions

1. **Select a Board**: Open **Project Settings** and verify a target board is selected.
2. **Internet on First Build**: On the first compile for a board family (e.g., `arduino:avr` or `esp32:esp32`), `arduino-cli` downloads the core toolchain and any extension libraries. Ensure internet access is available.
3. **Inspect Generated Code**: Check the live C++ preview in the Code Editor for missing inputs or mismatched block types.

---

## Upload Errors (AVRDUDE / Timeout)

### Solutions

1. **Use Desktop Mode for Flashing**: Browser-side upload in Web Server mode is not implemented yet.
2. **Nano Bootloader**: For Arduino Nano clones, check whether your board uses the **Old Bootloader** or **New Bootloader**.
3. **Disconnect RX/TX (Pins 0 and 1)**: Disconnect external modules wired to hardware serial pins 0 and 1 during upload.
4. **Reset Timing**: Press the physical reset button on the board just as the upload begins if auto-reset fails.

---

## Getting Additional Support

- [Getting Started Guide](./user/getting-started.md)
- [Web Server Guide](./user/web-server.md)
- [Frequently Asked Questions (FAQ)](./FAQ.md)
- [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions)
- [Report a Bug](../.github/ISSUE_TEMPLATE/bug_report.yml)
