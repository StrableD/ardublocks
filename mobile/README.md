# ArduBlocks Mobile

Mobile version of ArduBlocks designed specifically for tablets (Android and iOS).

## Prerequisites

- Node.js 18+
- Ionic CLI: `npm install -g @ionic/cli`
- Capacitor CLI: `npm install -g @capacitor/cli`

### Android Development
- Android Studio
- Android SDK (API 24+)
- Java 17+

### iOS Development (macOS only)
- Xcode 14+
- iOS 11+

## Installation

```bash
cd mobile
npm install
```

## Development

```bash
# Serve in browser (tablet view)
npm run ionic:serve

# Build for production
npm run ionic:build

# Sync with native platforms
npm run capacitor:sync
```

## Building for Mobile

### Android
```bash
# Build APK
npm run android:build

# Run on device/emulator
npm run android:run
```

### iOS
```bash
# Build iOS app
npm run ios:build

# Run on device/simulator (macOS only)
npm run ios:run
```

## Features

- **Tablet-Optimized UI**: Designed for larger screens (tablets only)
- **Offline Arduino CLI**: Bundled Arduino CLI for code compilation
- **Touch-Friendly Blocks**: Optimized Blockly interface for touch devices
- **File Management**: Save/load projects locally
- **Export Functionality**: Export Arduino sketches for use with Arduino IDE

## Platform-Specific Features

### Android
- APK distribution
- Android file system integration
- Hardware back button support

### iOS
- App Store distribution ready
- iOS file sharing integration
- iPad-optimized interface

## Limitations

- **Smartphone Support**: Not designed for smartphone screens (tablets only)
- **Code Upload**: Direct upload to Arduino boards not supported (export only)
- **Serial Monitor**: Not available (use desktop version for debugging)