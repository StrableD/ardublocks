#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Create a simple Express server for standalone web version
const serverTemplate = `
const express = require('express');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const ARDUINO_CLI_PATH = path.join(__dirname, 'arduino-cli', process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli');

// Serve static files
app.use(express.static(path.join(__dirname, 'web')));
app.use(express.json());

// Arduino CLI integration for web version
app.post('/api/arduino/compile', async (req, res) => {
  try {
    const { code, board } = req.body;
    
    // Create temporary sketch file
    const sketchDir = path.join(__dirname, 'temp', 'sketch_' + Date.now());
    const sketchFile = path.join(sketchDir, 'sketch.ino');
    
    fs.mkdirSync(sketchDir, { recursive: true });
    fs.writeFileSync(sketchFile, code);
    
    // Compile with Arduino CLI
    const compileProcess = spawn(ARDUINO_CLI_PATH, [
      'compile',
      '--fqbn', board || 'arduino:avr:uno',
      sketchDir
    ]);
    
    let output = '';
    let error = '';
    
    compileProcess.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    compileProcess.stderr.on('data', (data) => {
      error += data.toString();
    });
    
    compileProcess.on('close', (code) => {
      // Cleanup
      fs.rmSync(sketchDir, { recursive: true, force: true });
      
      if (code === 0) {
        res.json({ success: true, output });
      } else {
        res.json({ success: false, error });
      }
    });
    
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Export sketch endpoint
app.post('/api/arduino/export', (req, res) => {
  try {
    const { code, filename } = req.body;
    
    res.setHeader('Content-Disposition', \`attachment; filename="\${filename || 'sketch'}.ino"\`);
    res.setHeader('Content-Type', 'text/plain');
    res.send(code);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    version: '1.0.0',
    arduino_cli: fs.existsSync(ARDUINO_CLI_PATH)
  });
});

// Catch all handler: send back index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'web', 'index.html'));
});

app.listen(PORT, () => {
  console.log(\`ArduBlocks Standalone Server running on http://localhost:\${PORT}\`);
  console.log(\`Arduino CLI available: \${fs.existsSync(ARDUINO_CLI_PATH)}\`);
});
`;

const packageJsonTemplate = `{
  "name": "ardublocks-standalone",
  "version": "1.0.0",
  "description": "ArduBlocks Standalone Web Server",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}`;

const readmeTemplate = `# ArduBlocks Standalone Web Server

A complete, self-contained web server for ArduBlocks with integrated Arduino CLI.

## Features

- Complete web-based ArduBlocks interface
- Integrated Arduino CLI for code compilation
- Project export functionality
- No external dependencies required

## Installation

1. Extract the package
2. Run: \`npm install\`
3. Start: \`npm start\`

## Usage

1. Open your browser to http://localhost:3000
2. Create your Arduino projects using visual blocks
3. Compile and export your code
4. Use with Arduino IDE or upload via desktop version

## API Endpoints

- \`POST /api/arduino/compile\` - Compile Arduino code
- \`POST /api/arduino/export\` - Export sketch as .ino file
- \`GET /api/health\` - Server health check

## Requirements

- Node.js 18+
- Arduino CLI (bundled)

## Configuration

Set environment variables:
- \`PORT\` - Server port (default: 3000)
`;

// Create server directory
const serverDir = path.join(__dirname, '..', 'dist', 'web-server');
fs.mkdirSync(serverDir, { recursive: true });

// Write server files
fs.writeFileSync(path.join(serverDir, 'server.js'), serverTemplate.trim());
fs.writeFileSync(path.join(serverDir, 'package.json'), packageJsonTemplate.trim());
fs.writeFileSync(path.join(serverDir, 'README.md'), readmeTemplate.trim());

console.log('Web server built successfully at dist/web-server/');