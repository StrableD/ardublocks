# Troubleshooting Guide

This guide covers common issues and solutions encountered when setting up, developing, or using ArduBlocks.

---

## Table of Contents

- [Linux Serial Port Permission Denied (`dialout`)](#linux-serial-port-permission-denied-dialout)
- [Web Browser Serial Port Not Detected](#web-browser-serial-port-not-detected)
- [Board Compilation Fails](#board-compilation-fails)
- [Upload Errors (AVRDUDE / Timeout)](#upload-errors-avrdude--timeout)
- [Arduino CLI Binary Missing or Not Found](#arduino-cli-binary-missing-or-not-found)
- [Electron App Shows Blank Screen](#electron-app-shows-blank-screen)
- [Getting Additional Support](#getting-additional-support)

---

## Linux Serial Port Permission Denied (`dialout`)

### Symptom
On Linux distributions (Ubuntu, Debian, Fedora, Arch), the serial monitor cannot connect to the board, or upload fails with `Permission denied: '/dev/ttyUSB0'` or `'/dev/ttyACM0'`.

### Cause
By default, standard user accounts on Linux do not have read/write access to serial devices (`/dev/tty*`). These devices belong to the `dialout` or `uucp` group.

### Solution
1. Add your user account to the `dialout` group (or `uucp` on Arch Linux):
   ```bash
   # Debian / Ubuntu / Fedora / Mint
   sudo usermod -a -G dialout $USER

   # Arch Linux / Manjaro
   sudo usermod -a -G uucp $USER
   ```
2. **Log out of your Linux desktop session and log back in** (or restart your machine) for group permissions to take effect.
3. Verify your group membership:
   ```bash
   groups
   ```
   *The output should include `dialout` (or `uucp`).*

---

## Web Browser Serial Port Not Detected

### Symptom
The "Connect Device" or "Select Port" button in the web version does not open the browser port selector or shows "No compatible devices found".

### Solutions
1. **Ensure you are using a supported browser**:
   - Google Chrome, Microsoft Edge, Opera, or Brave (Chromium-based browsers).
   - Firefox and Safari do not support the Web Serial API.
2. **Enable Web Serial in browser flags** (if disabled):
   - Navigate to `chrome://flags/#enable-experimental-web-platform-features` and ensure it is set to **Enabled** or **Default**.
3. **Check USB cable**: Ensure you are using a data-capable USB cable (some charging cables only have power lines).
4. **Driver requirements**:
   - On Windows, verify that the CH340 / CP2102 / FTDI driver is installed in Device Manager if using clones of Arduino Uno/Nano.

---

## Board Compilation Fails

### Symptom
Clicking **Compile** produces an error such as `FQBN not found`, `missing core`, or syntax errors in generated C++.

### Solutions
1. **Check FQBN and Board Selection**: Ensure you have selected a valid board profile (e.g. Arduino Uno: `arduino:avr:uno`).
2. **Install Core Platforms**: If running the backend manually, ensure the AVR core is installed:
   ```bash
   ./dist/bin/arduino-cli core install arduino:avr
   ```
3. **Inspect Generated Code**: Toggle the Monaco code view to inspect the C++ code for any missing variables or mismatched block types.

---

## Upload Errors (AVRDUDE / Timeout)

### Symptom
Upload hangs or returns `avrdude: ser_open(): can't open device` or `stk500_recv(): programmer is not responding`.

### Solutions
1. **Serial Monitor Conflict**: Close the Serial Monitor before initiating an upload, as both cannot access the COM/tty port simultaneously.
2. **Bootloader Selection (Nano)**: If using an Arduino Nano, determine whether your board uses the **Old Bootloader** (328P old bootloader) or the **New Bootloader**.
3. **Reset Board**: Press the physical reset button on the board just as the upload begins.
4. **Disconnect Pin 0 (RX) and Pin 1 (TX)**: If external modules (e.g. Bluetooth HC-05, GPS) are wired to hardware serial pins 0 and 1, disconnect them during upload.

---

## Arduino CLI Binary Missing or Not Found

### Symptom
Backend fails to initialize with an error stating that `arduino-cli` binary is missing from `dist/bin/`.

### Solution
Run the project setup script from the root directory:
```bash
npm run postinstall
# or
tsx scripts/setup.ts
```
This script automatically downloads the correct `arduino-cli` release for your OS and CPU architecture.

---

## Electron App Shows Blank Screen

### Symptom
Running `npm run start:electron` opens a blank Electron window.

### Solution
1. Ensure the frontend dev server is running and accessible:
   ```bash
   npm run start:web:frontend
   ```
2. Verify port `5173` is available and not blocked by a firewall or other running service.
3. Check terminal logs for webpack compilation errors.

---

## Getting Additional Support

If your issue is not resolved:
1. Search [GitHub Discussions](https://github.com/StrableD/ardublocks/discussions).
2. Open an issue with full reproduction logs using our [Bug Report Template](../.github/ISSUE_TEMPLATE/bug_report.md).
