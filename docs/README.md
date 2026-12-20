# ArduBlocks Documentation

Welcome to the ArduBlocks documentation. Use the index below to find guides for end users, extension/device authors, and core contributors.

---

## For End Users

- **[Project README](../README.md)**: Overview, alpha feature matrix, downloads, and quick start.
- **[Getting Started Guide](./user/getting-started.md)**: Step-by-step setup, first Blink sketch, compiling, and uploading.
- **[Web Server Guide](./user/web-server.md)**: Running `ardublocks-server`, authentication tokens, HTTPS, and browser requirements.
- **[Frequently Asked Questions (FAQ)](./FAQ.md)**: Supported boards, offline usage, browsers, and extensions.
- **[Troubleshooting Guide](./TROUBLESHOOTING.md)**: Serial permissions, Linux WebKitGTK sandbox, unsigned binaries, and compile/upload fixes.

---

## For Contributors and Maintainers

- **[Contributing Guidelines](../.github/CONTRIBUTING.md)**: Prerequisites, `wails3 task` commands, testing, and PR checklist.
- **[Architecture Guide](./developer/architecture.md)**: Unified Wails v3 desktop/server model, tri-domain layout, and frontend controllers.
- **[Wails Service Bindings & Server Mode](./api/README.md)**: Go service contracts, generated TypeScript bindings, and server configuration.

### Extending ArduBlocks

- **[Extension Authoring Guide](./developer/extensions-authoring.md)**: Creating custom block packs and code generators.
    - [Extension Manifest v1](./developer/extensions/extension-manifest-v1.md) ([JSON Schema](./developer/extensions/schema.json))
    - [Extension Activation Lifecycle](./developer/extensions/activation-lifecycle.md)
    - [Extension Testing Guide](./developer/extensions/extension-testing.md)
- **[Device Authoring Guide](./developer/devices-authoring.md)**: Adding microcontroller definitions ([JSON Schema](./developer/devices/schema.json)).

---

## Community and Policies

- **[Support Guidelines](../.github/SUPPORT.md)**: Discussions, issue reporting, and hardware support checklist.
- **[Security Policy](../.github/SECURITY.md)**: Supported versions and private vulnerability reporting.
- **[Code of Conduct](../.github/CODE_OF_CONDUCT.md)**: Community standards.
