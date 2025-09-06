# ArduBlocks - Visual Arduino Programming Environment

ArduBlocks is a comprehensive, cross-platform development environment that represents Arduino commands as visual blocks and can compile and upload code directly to Arduino boards. Available for desktop, mobile, and web platforms with offline Arduino CLI integration.

## 🚀 Platform Availability

### 🖥️ Desktop Applications
- **Windows**: NSIS installer (.exe) and portable version
- **macOS**: DMG installer and ZIP archive (Intel & Apple Silicon)
- **Linux**: DEB packages, RPM packages, and TAR.GZ archives

### 📱 Mobile Applications
- **Android**: APK for tablets (Android 7.0+)
- **iOS**: App for tablets (iOS 11.0+)
- *Note: Optimized for tablets only - smartphone screens not supported*

### 🌐 Web Versions
- **Integration Version**: Embeddable in existing web servers
- **Standalone Version**: Complete package with built-in server
- **Online Demo**: Try without installation at [demo link]

## ✨ Features

### 🎨 Scratch-Style Visual Programming
- **Intuitive Block-Based Interface**: Drag-and-drop programming blocks similar to Scratch
- **Color-Coded Categories**: Organized blocks by functionality with distinctive colors
- **Real-Time Code Generation**: Instant Arduino C++ code generation from blocks
- **Multi-Language Support**: Available in German and English

### 🔧 Arduino Integration
- **Bundled Arduino CLI**: No external dependencies required
- **Direct Compilation**: Compile Arduino code directly within the environment
- **Board Upload**: Upload compiled code to Arduino boards via USB (desktop only)
- **Board Detection**: Automatic detection of connected Arduino boards
- **Serial Monitor**: Built-in serial communication monitoring (desktop only)
- **Library Management**: Install and manage Arduino libraries
- **Core Management**: Support for AVR, megaAVR, ESP32, and more

### 💻 Cross-Platform Support
- **Desktop Application**: Full-featured Electron app with hardware integration
- **Mobile Apps**: Touch-optimized interface for tablet programming
- **Web Versions**: Browser-based programming with compilation support
- **Offline Capability**: Works without internet connection

### 🌐 Internationalization
- **German Interface**: Complete German language support
- **English Interface**: Full English localization
- **Easy Language Switching**: Runtime language change capability

## 📦 Installation

### Desktop Application (Recommended)

#### Quick Install
Download the appropriate installer for your operating system from the [Releases](https://github.com/StrableD/ardublocks/releases) page:

- **Windows**: Download `.exe` installer or portable `.zip`
- **macOS**: Download `.dmg` installer or `.zip` archive
- **Linux**: Download `.deb`, `.rpm`, or `.tar.gz` package

#### From Source

##### Prerequisites
- Node.js 18+
- Arduino CLI (automatically bundled)

##### Installation Steps
```bash
# Clone the repository
git clone https://github.com/StrableD/ardublocks.git
cd ardublocks

# Install dependencies
npm install

# Build the application
npm run build

# Start the application
npm start
```

##### Development Mode
```bash
# Start in development mode with hot reload
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

### Mobile Applications

#### Android
1. Download the APK from [Releases](https://github.com/StrableD/ardublocks/releases)
2. Enable "Install from unknown sources" in your tablet settings
3. Install the APK file

#### iOS
1. Download from TestFlight (beta) or App Store (when available)
2. Requires iOS 11.0+ and tablet device

### Web Versions

#### Integration Version
For embedding in existing web servers:

```bash
# Download and extract web-integration package
# Serve the files from your web server
```

#### Standalone Version
Complete package with built-in server:

```bash
# Download and extract web-standalone package
cd ardublocks-standalone

# Windows
install.bat

# Linux/macOS
./install.sh

# Start server
npm start
# Open browser to http://localhost:3000
```

### Arduino CLI Setup

ArduBlocks includes a bundled Arduino CLI, but you can also use system-installed versions:

```bash
# Install Arduino CLI (optional - bundled version is recommended)
curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | sh

# Core libraries are automatically installed:
# - arduino:avr (Uno, Nano, Pro Mini, etc.)
# - arduino:megaavr (Uno WiFi Rev2, Nano Every)
# Additional cores can be installed from within the application
```

## Usage

### Getting Started

1. **Launch ArduBlocks**: Start the desktop application or open the web version
2. **Connect Arduino**: Connect your Arduino board via USB
3. **Create Your Program**: Drag blocks from the toolbox to the workspace
4. **Generate Code**: Click the "Generate" button to see the Arduino code
5. **Upload**: Click "Upload" to compile and transfer to your Arduino

### Block Categories

#### 🟦 Setup & Control (Blue)

- **Setup Block**: Main setup function (runs once)
- **Loop Block**: Main loop function (runs continuously)
- **Delay**: Pause execution for specified time

#### 🟠 Digital I/O (Orange) 

- **Digital Write**: Set pin HIGH or LOW
- **Digital Read**: Read digital pin state
- **Pin Mode**: Configure pin as INPUT or OUTPUT

#### 🟡 Analog I/O (Yellow)

- **Analog Write**: PWM output (0-255)
- **Analog Read**: Read analog pin value (0-1023)

#### 🟢 Motors & Servos (Green)

- **Servo Control**: Control servo motor position
- **Motor Control**: Basic DC motor control

#### 🟣 Sensors (Purple)

- **Ultrasonic Sensor**: Distance measurement
- **Button Input**: Button state detection
- **Potentiometer**: Analog value reading

#### 🔴 Communication (Red)

- **Serial Print**: Send data to serial monitor
- **Serial Begin**: Initialize serial communication

#### ⚫ Logic & Math (Gray)

- **If/Else**: Conditional statements
- **Loops**: Repeat and while loops
- **Math Operations**: Arithmetic and comparison
- **Variables**: Create and use variables

### Example Projects

#### LED Blink

```txt
Setup:
├── Pin Mode: Pin 13, OUTPUT

Loop:
├── Digital Write: Pin 13, HIGH
├── Delay: 1000ms
├── Digital Write: Pin 13, LOW
└── Delay: 1000ms
```

#### Temperature Monitor

```txt
Setup:
├── Serial Begin: 9600
├── Pin Mode: A0, INPUT

Loop:
├── Analog Read: A0 → temperature
├── Serial Print: "Temperature: "
├── Serial Print: temperature
└── Delay: 2000ms
```

## Architecture

### Project Structure

```txt
ardublocks/
├── src/
│   ├── main/                 # Electron main process
│   │   ├── ArduinoManager.ts  # Arduino CLI integration
│   │   ├── SerialPortManager.ts # Serial communication
│   │   └── ProjectManager.ts   # Project file handling
│   ├── preload/              # Secure IPC bridge
│   ├── renderer/             # Frontend application
│   │   ├── blockly/          # Blockly integration
│   │   │   ├── blocks/       # Custom block definitions
│   │   │   └── generators/   # Code generators
│   │   ├── ArduinoBlocksApp.ts # Main app logic
│   │   └── index.html        # UI template
│   └── shared/               # Common code
│       ├── types.ts          # TypeScript definitions
│       └── i18n.ts           # Internationalization
├── build/                    # Build output
├── dist/                     # Distribution files
└── docs/                     # Documentation
```

### Technology Stack

#### Frontend
- **Blockly**: Visual programming blocks
- **TypeScript**: Type-safe development
- **Custom CSS**: Scratch-inspired design
- **HTML5**: Modern web standards

#### Backend (Electron)
- **Node.js**: JavaScript runtime
- **Arduino CLI**: Arduino compilation and upload
- **SerialPort**: Hardware communication
- **Electron**: Cross-platform desktop app

#### Mobile (Ionic/Capacitor)
- **Ionic Angular**: Mobile framework
- **Capacitor**: Native bridge
- **Cordova Plugins**: Hardware access

#### Build Tools
- **Vite**: Fast development and building
- **ESLint**: Code quality
- **TypeScript Compiler**: Type checking
- **Electron Builder**: Desktop packaging
- **GitHub Actions**: CI/CD pipeline

## 🏗️ Building & Deployment

### Build All Platforms

```bash
# Install dependencies
npm install

# Build all versions
npm run build                    # Desktop (Electron)
npm run build:web:integration   # Web integration
npm run build:web:standalone    # Web standalone
cd mobile && npm run ionic:build # Mobile apps
```

### Platform-Specific Builds

#### Desktop Packaging
```bash
# Windows
npm run package:windows:nsis    # NSIS installer
npm run package:windows:portable # Portable ZIP

# macOS  
npm run package:macos:dmg       # DMG installer
npm run package:macos:zip       # ZIP archive

# Linux
npm run package:linux:deb       # Debian package
npm run package:linux:rpm       # RPM package
npm run package:linux:tar.gz    # TAR.GZ archive
```

#### Mobile Builds
```bash
cd mobile

# Android
npm run android:build           # Build APK
npm run android:run             # Run on device

# iOS (macOS only)
npm run ios:build               # Build iOS app
npm run ios:run                 # Run on simulator
```

#### Web Deployment
```bash
# Integration version (for existing servers)
npm run build:web:integration
# Deploy contents of dist/web-integration/

# Standalone version (with server)
npm run build:web:standalone
# Deploy contents of dist/web-standalone/
# Run: npm install && npm start
```

### Continuous Integration

The project uses GitHub Actions for automated building and testing:

- **On Push/PR**: Run tests and linting
- **On Release**: Build all platform versions automatically
- **Artifacts**: All builds available as downloadable artifacts

#### Manual Release Process
1. Update version in `package.json`
2. Create and push git tag: `git tag v1.x.x && git push --tags`
3. Create GitHub release
4. Builds are triggered automatically
5. Download artifacts and attach to release

### Arduino CLI Integration

#### Bundled CLI Download
```bash
cd arduino-cli
node download-arduino-cli.js     # Download latest CLI for all platforms
```

#### Core Management
```bash
# Essential cores are auto-installed:
# - arduino:avr (Uno, Nano, etc.)
# - arduino:megaavr (Uno WiFi Rev2, etc.)

# Additional cores can be installed via the UI or programmatically
```

## Contributing

### Development Setup

1. Fork the repository
2. Clone your fork: `git clone https://github.com/yourusername/ardublocks.git`
3. Create a feature branch: `git checkout -b feature/new-feature`
4. Install dependencies: `npm install`
5. Start development: `npm run dev`

### Adding New Blocks

1. Create block definition in `src/renderer/blockly/blocks/`
2. Add code generator in `src/renderer/blockly/generators/`
3. Add translations in `src/shared/i18n.ts`
4. Update toolbox in block registration

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- **Blockly Team**: For the visual programming framework
- **Arduino**: For the open-source hardware platform
- **Scratch**: For inspiration on educational programming interfaces
- **Electron**: For cross-platform desktop capabilities

---

**ArduBlocks** - Making Arduino programming accessible through visual blocks! 🚀 - Visual Arduino Programming Environment

Eine benutzerfreundliche, visuelle Programmierumgebung für Arduino-Entwicklung mit Scratch-ähnlichen Blöcken.

## 🎯 Projektziele

ArduBlocks ist eine vollständige Entwicklungsumgebung, die es ermöglicht:

- **Visuelle Programmierung**: Drag-and-Drop Blöcke anstatt Code schreiben
- **Arduino-Integration**: Direkte Kompilierung und Upload auf Arduino-Boards
- **Offline verfügbar**: Vollständig offline nutzbar ohne Internetverbindung
- **Cross-Platform**: Desktop (Windows, macOS, Linux), Web und Mobile (geplant)
- **Einsteigerfreundlich**: Perfekt für Bildung und Arduino-Einsteiger

## 🏗️ Projektstruktur

```txt
ardublocks/
├── src/
│   ├── main/                  # Electron Main Process
│   │   ├── main.ts           # Haupteinstiegspunkt
│   │   ├── arduino/          # Arduino-Integration
│   │   ├── serial/           # Serielle Kommunikation
│   │   └── project/          # Projekt-Management
│   ├── preload/              # Preload Scripts für sichere IPC
│   ├── renderer/             # Frontend (Vue.js + Blockly)
│   │   ├── main.ts          # Frontend-Einstiegspunkt
│   │   ├── core/            # Hauptanwendungslogik
│   │   └── blockly/         # Blockly-Integration
│   ├── shared/              # Geteilte Typen und Utils
│   └── web/                 # Web-Version (Vite)
├── mobile/                  # Mobile App (Ionic/Capacitor)
├── docs/                    # Dokumentation
└── tools/                   # Build-Tools und Scripts
```

## 🚀 Features

### ✅ Bereits implementiert

- **Projektstruktur**: Modulare, erweiterbare Architektur
- **Electron-App**: Desktop-Anwendung für alle Betriebssysteme
- **Arduino-Integration**: Board-Erkennung und Code-Kompilierung
- **Blockly-Integration**: Visuelle Programmierung mit Arduino-Blöcken
- **Serial Monitor**: Überwachung der seriellen Kommunikation
- **Projekt-Management**: Speichern/Laden von Projekten

### 🛠️ Arduino-Blöcke

- **Basis**: setup(), loop(), delay(), Serial-Kommunikation
- **Digital I/O**: pinMode(), digitalWrite(), digitalRead()
- **Analog I/O**: analogRead(), analogWrite(), map()
- **Sensoren**: Ultraschall (HC-SR04), DHT (Temperatur/Luftfeuchtigkeit), Lichtsensor
- **Aktoren**: Servo-Motoren, DC-Motoren, Buzzer

### 📱 Geplante Erweiterungen

- **Web-Version**: Browser-basierte Nutzung
- **Mobile Apps**: iOS und Android Unterstützung
- **Erweiterte Blöcke**: WiFi, Bluetooth, LCD, mehr Sensoren
- **Cloud-Sync**: Projekt-Synchronisation zwischen Geräten
- **Tutorials**: Integrierte Lern-Materialien

## 🔧 Installation & Entwicklung

### Voraussetzungen

- Node.js 18+
- Arduino CLI (für Hardware-Integration)
- Git

### Setup

```bash
# Repository klonen
git clone https://github.com/StrableD/ardublocks.git
cd ardublocks

# Dependencies installieren
npm install

# Entwicklungsserver starten
npm run dev

# Electron-App bauen
npm run build

# Tests ausführen
npm test
```

### Arduino CLI Setup

ArduBlocks benötigt Arduino CLI für die Hardware-Integration:

```bash
# Arduino CLI installieren (beispielhaft für Linux)
curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | sh

# Core-Bibliotheken installieren
arduino-cli core update-index
arduino-cli core install arduino:avr
```

## 📁 Technologie-Stack

- **Frontend**: Vue.js 3, TypeScript, Blockly
- **Desktop**: Electron mit Vite
- **Arduino**: Arduino CLI, SerialPort (Node.js)
- **Mobile**: Ionic + Capacitor (geplant)
- **Web**: Vite, Web Serial API (geplant)
- **Build**: Electron Builder, Vite

## 🔌 Arduino-Integration

### Unterstützte Boards

- Arduino Uno
- Arduino Nano
- Arduino Leonardo  
- Arduino Mega 2560
- ESP8266 (geplant)
- ESP32 (geplant)

### Funktionen

- **Automatische Board-Erkennung**: Erkennt angeschlossene Arduino-Boards
- **Code-Kompilierung**: Konvertiert Blöcke zu Arduino C++ Code
- **Upload**: Direkter Upload auf das Board
- **Serial Monitor**: Echtzeitüberwachung der seriellen Ausgabe

## 🎓 Bildungsnutzung

ArduBlocks ist speziell für den Bildungsbereich entwickelt:

- **Einsteigerfreundlich**: Keine Programmier-Vorkenntnisse nötig
- **Fehlerreduzierung**: Visuelle Blöcke verhindern Syntax-Fehler
- **Sofortiges Feedback**: Direkter Test auf Hardware
- **Projektbasiertes Lernen**: Vollständige Projekte speichern und teilen

## 🤝 Beitragen

Beiträge sind willkommen! Bitte beachte:

1. Fork das Repository
2. Erstelle einen Feature-Branch (`git checkout -b feature/AmazingFeature`)
3. Committe deine Änderungen (`git commit -m 'Add some AmazingFeature'`)
4. Push zum Branch (`git push origin feature/AmazingFeature`)
5. Öffne eine Pull Request

### Entwicklungs-Guidelines

- Verwende TypeScript für alle neuen Dateien
- Dokumentiere neue Funktionen
- Teste deine Änderungen
- Folge der bestehenden Code-Struktur

## 📄 Lizenz

Dieses Projekt steht unter der MIT Lizenz - siehe [LICENSE](LICENSE) Datei für Details.

## 🆘 Support

- **Issues**: GitHub Issues für Bug Reports und Feature Requests
- **Diskussionen**: GitHub Discussions für allgemeine Fragen
- **Wiki**: Ausführliche Dokumentation im GitHub Wiki

## 🔮 Roadmap

### Version 1.0 (MVP)

- [x] Grundlegende Projektstruktur
- [x] Electron Desktop App
- [x] Arduino-Integration
- [x] Basis-Blockly-Blöcke
- [ ] Vollständige Board-Unterstützung
- [ ] Projekt Import/Export
- [ ] Beispiel-Projekte

### Version 1.1

- [ ] Web-Version
- [ ] Erweiterte Blöcke
- [ ] Deutscher Sprachsupport
- [ ] Tutorial-System

### Version 2.0

- [ ] Mobile Apps
- [ ] Cloud-Integration
- [ ] Kollaborative Features
- [ ] Plugin-System

## 🎉 Danksagungen

- **Blockly Team**: Für die fantastische visuelle Programmierplattform
- **Arduino Community**: Für die Open-Source Hardware-Plattform
- **Electron Team**: Für das Cross-Platform Framework

---

**ArduBlocks** - Making Arduino programming accessible for everyone! 🚀
This is a offline, block-based Editor for Arduino. It uses the Scratch Blocks as GUI, compiles them to Arduino code and pushes the code on to your Arduino board.
