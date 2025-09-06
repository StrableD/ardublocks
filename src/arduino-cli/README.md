# Arduino CLI Integration Module

This module provides a comprehensive Arduino CLI integration for ArduBlocks, enabling cross-platform Arduino development with native compilation and uploading capabilities across desktop, web, and mobile platforms.

## Architecture Overview

ArduBlocks now implements a multi-layered Arduino CLI integration approach:

### Desktop & Electron
- **Native Arduino CLI**: Full Arduino CLI binary integration for maximum compatibility
- **Direct Hardware Access**: Complete board detection, compilation, and upload capabilities
- **Offline Functionality**: Complete offline development environment

### Web & Mobile
- **TypeScript CLI Interface**: Lightweight TypeScript implementation of core Arduino CLI functionality
- **WebAssembly Compilation**: Browser-based Arduino code compilation using WebAssembly
- **Cross-Platform API**: Unified API that works seamlessly across all platforms

## Platform-Specific Implementation

### Desktop (Electron)
```typescript
// Uses bundled Arduino CLI binaries
const manager = new ArduinoManager();
await manager.compileSketch(code, 'arduino:avr:uno');
await manager.uploadSketch(code, 'arduino:avr:uno', '/dev/ttyUSB0');
```

### Web & Mobile (TypeScript/WASM)
```typescript
// Uses TypeScript implementation with WebAssembly compilation
const manager = new WebArduinoManager();
await manager.compileSketch(code, 'arduino:avr:uno'); // Compiles in browser
const hexFile = await manager.getCompiledHex(); // Returns hex for export
```

## Core Features

### Enhanced Board Management
- **Auto-Detection**: Intelligent board detection across platforms
- **Detailed Configuration**: Comprehensive board configuration retrieval
- **Multi-Platform Support**: Consistent board handling across all platforms

### Advanced Compilation
- **Multi-Platform Compilation**: 
  - Desktop: Native Arduino CLI compilation
  - Web/Mobile: WebAssembly-based compilation
- **Library Management**: Automatic library dependency resolution
- **Error Handling**: Detailed compilation error reporting and suggestions

### Library Management
- **Search & Install**: Programmatic library search and installation
- **Dependency Resolution**: Automatic handling of library dependencies
- **Version Management**: Support for specific library versions

## Installation & Setup

### Desktop Environment
1. Arduino CLI binaries are automatically bundled
2. Essential cores (AVR, megaAVR) pre-installed
3. Ready for immediate use

### Web Environment
1. WebAssembly modules automatically loaded
2. Core libraries bundled for offline use
3. Browser-based compilation ready

### Mobile Environment
1. Optimized TypeScript implementation
2. Touch-friendly interface for tablet development
3. Project export for Arduino IDE

## API Reference

### Core ArduinoManager Methods
```typescript
// Board Operations
await manager.detectBoards(): Promise<ArduinoBoard[]>
await manager.getBoardDetails(fqbn: string): Promise<BoardDetails>

// Compilation
await manager.compileSketch(code: string, board: string): Promise<CompileResult>
await manager.uploadSketch(code: string, board: string, port: string): Promise<UploadResult>

// Library Management
await manager.installLibrary(library: string): Promise<boolean>
await manager.searchLibraries(query: string): Promise<Library[]>

// Core Management
await manager.getInstalledCores(): Promise<string[]>
await manager.installBoardCore(core: string): Promise<boolean>
```

### Platform Detection
```typescript
const platform = ArduinoPlatform.detect();
const manager = ArduinoPlatform.createManager(platform);
```

## Cross-Platform Compatibility

### File System Access
- **Desktop**: Direct file system access for project management
- **Web**: Browser File System Access API with fallback to downloads
- **Mobile**: Capacitor File System plugin for native file access

### Hardware Communication
- **Desktop**: Direct serial port communication via Node.js
- **Web**: Web Serial API (where supported) with server fallback
- **Mobile**: Native serial communication via Capacitor plugins

## Size Optimizations

### Bundled Components
- **Essential Cores Only**: Arduino AVR and megaAVR cores included by default
- **On-Demand Installation**: Additional cores installable as needed
- **Platform-Specific Binaries**: Only relevant binaries included per platform

### Performance Optimizations
- **Lazy Loading**: Components loaded only when needed
- **Caching**: Intelligent caching of compilation results and libraries
- **Background Operations**: Non-blocking operations for better UX

## Testing

### Comprehensive Test Coverage
```bash
npm run test:arduino-cli        # Test Arduino CLI integration
npm run test:cross-platform     # Test platform compatibility
npm run test:compilation        # Test compilation across platforms
```

### Edge Case Handling
- **Network Connectivity**: Graceful handling of offline scenarios
- **Permission Issues**: Clear error messages for permission problems
- **Hardware Conflicts**: Detection and resolution of port conflicts

## Development Guidelines

### Adding New Board Support
1. Add board definition to `src/arduino-cli/boards/`
2. Include core installation instructions
3. Add platform-specific configuration
4. Update tests to include new board

### Extending Compilation Features
1. Implement in base ArduinoManager class
2. Add platform-specific implementations
3. Ensure cross-platform compatibility
4. Add comprehensive tests

## License

This module is licensed under the Apache License 2.0, consistent with the ArduBlocks project licensing.