# ArduBlocks Mobile

Cross-platform mobile application for ArduBlocks, providing visual Arduino programming optimized for tablet devices with enhanced touch interface and native Arduino CLI integration.

## Platform Support

### Android Tablets
- **Minimum Version**: Android 7.0 (API level 24)
- **Target Devices**: Tablets with screen size ≥ 7 inches
- **Distribution**: APK direct download and Google Play Store ready
- **Architecture**: ARM64, ARMv7 support

### iOS Tablets
- **Minimum Version**: iOS 11.0
- **Target Devices**: iPad (all models), iPad Air, iPad Pro
- **Distribution**: TestFlight and App Store ready
- **Architecture**: ARM64 (Apple Silicon optimized)

## Architecture

### Mobile-Specific Arduino CLI Integration
The mobile version features a sophisticated Arduino CLI integration designed for mobile constraints:

#### TypeScript Arduino Engine
- **Cross-Platform Compilation**: Pure TypeScript implementation of Arduino compilation
- **WebAssembly Integration**: Browser-grade compilation engine for mobile devices
- **Offline Functionality**: Complete offline Arduino development environment
- **Memory Optimized**: Designed for mobile memory constraints

#### Native Capabilities
```typescript
// Enhanced mobile Arduino manager
const mobileManager = new MobileArduinoManager();

// Compile Arduino code natively on mobile
const result = await mobileManager.compileSketch(code, 'arduino:avr:uno');

// Export for transfer to desktop/web
const project = await mobileManager.exportProject(projectData);
```

## Development Environment

### Prerequisites
- **Node.js**: 18+ (LTS recommended)
- **Ionic CLI**: `npm install -g @ionic/cli@latest`
- **Capacitor CLI**: `npm install -g @capacitor/cli@latest`

### Android Development
- **Android Studio**: Electric Eel (2022.1.1) or newer
- **Android SDK**: API level 33+ (compile), API level 24+ (minimum)
- **Java Development Kit**: JDK 17 (recommended)
- **Gradle**: 7.6+ (included with Android Studio)

### iOS Development (macOS Required)
- **Xcode**: 14.0+ (latest stable recommended)
- **iOS SDK**: iOS 16.0+ (compile), iOS 11.0+ (deployment target)
- **macOS**: 12.0+ (Monterey)
- **Apple Developer Account**: Required for device testing and distribution

## Installation & Setup

### Development Setup
```bash
# Clone and enter mobile directory
cd src/mobile

# Install dependencies
npm install

# Initialize Capacitor
npm run capacitor:sync
```

### Platform Preparation
```bash
# Add iOS platform (macOS only)
npx cap add ios

# Add Android platform
npx cap add android

# Sync web assets with native platforms
npx cap sync
```

## Development Workflow

### Live Development
```bash
# Serve in browser with tablet viewport
npm run ionic:serve

# Live reload on device (iOS)
npm run ionic:capacitor:run:ios --livereload

# Live reload on device (Android)
npm run ionic:capacitor:run:android --livereload
```

### Building Applications

#### Android Build Process
```bash
# Build web assets
npm run ionic:build

# Sync with Android project
npm run capacitor:sync

# Generate signed APK
npm run android:build

# Build AAB for Play Store
npm run android:build:aab
```

#### iOS Build Process
```bash
# Build web assets
npm run ionic:build

# Sync with iOS project
npm run capacitor:sync

# Build iOS app
npm run ios:build

# Build for App Store
npm run ios:build:store
```

## Enhanced Features

### Mobile-Optimized Interface
- **Touch-First Design**: Redesigned Blockly blocks for touch interaction
- **Gesture Support**: Swipe, pinch, and multi-touch gesture recognition
- **Responsive Layout**: Adaptive interface for different tablet orientations
- **Accessibility**: Full VoiceOver (iOS) and TalkBack (Android) support

### Advanced Arduino Integration
```typescript
// Mobile-optimized Arduino compilation
class MobileArduinoManager {
  async compileSketch(code: string, board: string): Promise<CompileResult> {
    // Uses WebAssembly-based Arduino compiler
    // Optimized for mobile CPU constraints
    // Supports all major Arduino boards
  }
  
  async validateCode(code: string): Promise<ValidationResult> {
    // Real-time code validation
    // Syntax highlighting and error detection
    // Mobile-optimized performance
  }
  
  async exportProject(format: 'ino' | 'zip' | 'json'): Promise<ExportResult> {
    // Multiple export formats
    // Integration with mobile sharing APIs
    // Cloud sync capabilities
  }
}
```

### File Management & Sharing
- **Native File Access**: iOS Files app and Android file manager integration
- **Cloud Sync**: iCloud (iOS) and Google Drive (Android) integration
- **Project Sharing**: AirDrop (iOS) and Android Beam support
- **Export Options**: .ino files, ZIP archives, and JSON project format

### Platform-Specific Features

#### Android Exclusive Features
- **Material Design 3**: Latest Material Design components
- **Adaptive Icons**: Dynamic icon theming support
- **Shortcut Support**: Quick actions from launcher
- **File Provider**: Secure file sharing with other apps
- **Hardware Back Button**: Intelligent navigation handling

#### iOS Exclusive Features
- **Human Interface Guidelines**: Native iOS design patterns
- **iPad Multitasking**: Split View and Slide Over support
- **Apple Pencil**: Enhanced precision for block manipulation
- **Shortcuts Integration**: Siri Shortcuts for quick project access
- **Handoff**: Seamless transition between iOS devices

## Testing & Quality Assurance

### Automated Testing
```bash
# Unit tests
npm run test

# E2E tests (mobile)
npm run test:e2e:mobile

# Platform-specific tests
npm run test:android
npm run test:ios
```

### Device Testing
```bash
# Android testing
npm run android:test:device

# iOS testing (requires physical device)
npm run ios:test:device

# Automated UI testing
npm run test:ui:automated
```

## Performance Optimizations

### Mobile-Specific Optimizations
- **Lazy Loading**: Dynamic module loading for faster startup
- **Asset Optimization**: Compressed images and minified assets
- **Memory Management**: Efficient garbage collection for long sessions
- **Battery Optimization**: Background task management for extended use

### Arduino Compilation Performance
- **Incremental Compilation**: Only recompile changed components
- **Caching Strategy**: Intelligent caching of compilation artifacts
- **Background Processing**: Non-blocking compilation for better UX
- **Progress Tracking**: Real-time compilation progress indicators

## Distribution & Deployment

### Android Distribution
- **Direct APK**: Direct download from GitHub releases
- **Google Play Store**: Production-ready AAB packages
- **Enterprise Distribution**: Custom APK signing for organizations
- **Beta Testing**: Firebase App Distribution integration

### iOS Distribution
- **TestFlight**: Beta testing through Apple TestFlight
- **App Store**: Production distribution via App Store
- **Enterprise Distribution**: iOS Enterprise Program support
- **Development**: Adhoc distribution for development teams

## Troubleshooting

### Common Issues
1. **Build Failures**: Check Node.js version compatibility
2. **Device Detection**: Ensure USB debugging enabled (Android)
3. **iOS Signing**: Verify Apple Developer account configuration
4. **Performance**: Consider device memory and CPU limitations

### Debug Mode
```bash
# Enable debug logging
npm run ionic:serve --debug

# Native debugging (Android)
npm run android:debug

# Native debugging (iOS)
npm run ios:debug
```

## License

This mobile application is licensed under the Apache License 2.0, maintaining consistency with the ArduBlocks project licensing.