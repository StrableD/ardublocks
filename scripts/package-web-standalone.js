#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function packageWebStandalone() {
  const sourceDir = path.join(__dirname, '..', 'dist');
  const targetDir = path.join(sourceDir, 'web-standalone');
  
  console.log('Creating standalone web package...');
  
  // Create target directory
  fs.mkdirSync(targetDir, { recursive: true });
  
  // Copy web integration files
  const webIntegrationDir = path.join(sourceDir, 'web-integration');
  const webTargetDir = path.join(targetDir, 'web');
  
  if (fs.existsSync(webIntegrationDir)) {
    console.log('Copying web files...');
    execSync(`cp -r "${webIntegrationDir}" "${webTargetDir}"`);
  }
  
  // Copy server files
  const serverDir = path.join(sourceDir, 'web-server');
  if (fs.existsSync(serverDir)) {
    console.log('Copying server files...');
    const serverFiles = ['server.js', 'package.json', 'README.md'];
    serverFiles.forEach(file => {
      const sourcePath = path.join(serverDir, file);
      const targetPath = path.join(targetDir, file);
      if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, targetPath);
      }
    });
  }
  
  // Create installation script for Windows
  const installBatTemplate = `@echo off
echo Installing ArduBlocks Standalone Web Server...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

echo Installing dependencies...
npm install

echo.
echo Installation complete!
echo.
echo To start ArduBlocks:
echo   npm start
echo.
echo Then open your browser to: http://localhost:3000
echo.
pause`;

  // Create installation script for Unix
  const installShTemplate = `#!/bin/bash

echo "Installing ArduBlocks Standalone Web Server..."
echo

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed or not in PATH"
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

echo "Installing dependencies..."
npm install

echo
echo "Installation complete!"
echo
echo "To start ArduBlocks:"
echo "  npm start"
echo
echo "Then open your browser to: http://localhost:3000"
echo`;

  // Create startup scripts
  const startBatTemplate = `@echo off
echo Starting ArduBlocks Standalone Web Server...
echo.
echo Open your browser to: http://localhost:3000
echo Press Ctrl+C to stop the server
echo.
npm start`;

  const startShTemplate = `#!/bin/bash
echo "Starting ArduBlocks Standalone Web Server..."
echo
echo "Open your browser to: http://localhost:3000"
echo "Press Ctrl+C to stop the server"
echo
npm start`;

  // Create uninstall scripts
  const uninstallBatTemplate = `@echo off
echo Uninstalling ArduBlocks Standalone Web Server...
echo.

if exist node_modules (
    echo Removing dependencies...
    rmdir /s /q node_modules
)

if exist package-lock.json (
    del package-lock.json
)

echo.
echo Uninstallation complete!
echo You can safely delete this folder.
pause`;

  const uninstallShTemplate = `#!/bin/bash
echo "Uninstalling ArduBlocks Standalone Web Server..."
echo

if [ -d "node_modules" ]; then
    echo "Removing dependencies..."
    rm -rf node_modules
fi

if [ -f "package-lock.json" ]; then
    rm package-lock.json
fi

echo
echo "Uninstallation complete!"
echo "You can safely delete this folder."`;

  // Write installation and startup scripts
  fs.writeFileSync(path.join(targetDir, 'install.bat'), installBatTemplate);
  fs.writeFileSync(path.join(targetDir, 'install.sh'), installShTemplate);
  fs.writeFileSync(path.join(targetDir, 'start.bat'), startBatTemplate);
  fs.writeFileSync(path.join(targetDir, 'start.sh'), startShTemplate);
  fs.writeFileSync(path.join(targetDir, 'uninstall.bat'), uninstallBatTemplate);
  fs.writeFileSync(path.join(targetDir, 'uninstall.sh'), uninstallShTemplate);
  
  // Make scripts executable on Unix
  try {
    execSync(`chmod +x "${path.join(targetDir, 'install.sh')}"`);
    execSync(`chmod +x "${path.join(targetDir, 'start.sh')}"`);
    execSync(`chmod +x "${path.join(targetDir, 'uninstall.sh')}"`);
  } catch (err) {
    // Ignore errors on Windows
  }
  
  // Create README for standalone package
  const standaloneReadmeTemplate = `# ArduBlocks Standalone Web Server

Complete standalone package for running ArduBlocks as a web application with integrated server.

## Quick Start

### Windows
1. Double-click \`install.bat\` to install dependencies
2. Double-click \`start.bat\` to start the server
3. Open your browser to http://localhost:3000

### Linux/macOS
1. Run \`./install.sh\` to install dependencies
2. Run \`./start.sh\` to start the server
3. Open your browser to http://localhost:3000

## Manual Installation

\`\`\`bash
npm install
npm start
\`\`\`

## Features

- Complete ArduBlocks visual programming interface
- Integrated Arduino CLI for code compilation
- Project save/load functionality
- Export Arduino sketches (.ino files)
- No external dependencies (except Node.js)

## Requirements

- Node.js 18 or higher
- Modern web browser

## Uninstallation

### Windows
Double-click \`uninstall.bat\`

### Linux/macOS
Run \`./uninstall.sh\`

## Troubleshooting

1. **Server won't start**: Ensure Node.js 18+ is installed
2. **Port already in use**: Set PORT environment variable: \`PORT=3001 npm start\`
3. **Compilation fails**: Arduino CLI is bundled and should work automatically

## Support

For issues and documentation, visit: https://github.com/StrableD/ardublocks
`;

  fs.writeFileSync(path.join(targetDir, 'README.md'), standaloneReadmeTemplate);
  
  console.log('Standalone web package created successfully!');
  console.log(`Location: ${targetDir}`);
}

packageWebStandalone().catch(console.error);