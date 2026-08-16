# ArduBlocks Documentation Hub

Welcome to the official documentation for **ArduBlocks**, a visual block-based programming environment for Arduino development.

---

## 📚 Documentation Structure

### 👤 User Guides

- **[Getting Started](./user/getting-started.md)**: How to run ArduBlocks, connect boards, build block programs, compile, upload, and monitor serial output.
- **[Frequently Asked Questions (FAQ)](./FAQ.md)**: Answers to common questions regarding supported boards, browsers, extensions, and offline usage.
- **[Troubleshooting Guide](./TROUBLESHOOTING.md)**: Step-by-step diagnostic guide for Linux serial port permissions (`dialout`), Web Serial API connectivity, board compilation, and upload issues.

---

### 💻 Developer Guides

- **[System Architecture Guide](./developer/architecture.md)**: Deep-dive architecture overview covering dual-runtime models (Electron desktop vs Web), the Link RPC layer, subsystem boundaries, and data flows.
- **[Codebase Structure](../../STRUCTURE.md)**: Directory tree map, layer responsibilities, and modular component layout.
- **[Developer Contributing Guide](./developer/CONTRIBUTING.md)**: Developer setup, common scripts, project conventions, testing, and pull request checklist.
- **[Extension Author Guide](./developer/extensions-authoring.md)**: Comprehensive guide to creating custom Blockly blocks, toolbox categories, and language code generators.
- **[Extension Manifest v1 Specification](./developer/extensions/extension-manifest-v1.md)**: Detailed JSON schema, validation rules, required/optional fields, and error codes for `manifest.json`.
- **[Extension Activation Lifecycle](./developer/extensions/activation-lifecycle.md)**: Architectural state machine, transitions, error handling, and recovery strategies for extensions.
- **[Device Author Guide](./developer/devices-authoring.md)**: Guide on adding support for new boards, vendor/family hierarchies, FQBN mapping, and `definition.json` schema.

---

### 🔌 API Reference

- **[API Overview](./api/README.md)**: Architecture of the link and communication layer between frontend clients and backend services.
- **[API Endpoints](./api/api-endpoints.md)**: Complete reference of all available RPC / IPC / HTTP endpoints for Arduino CLI operations, device discovery, and extension management.

---

## 🚀 Quick Reference Commands

```bash
# Install dependencies & initialize arduino-cli
npm install

# Start development (Web target)
npm run start:web

# Start development (Electron Desktop target)
npm run start:electron

# Run tests
npm test

# Run linter
npm run lint
```
