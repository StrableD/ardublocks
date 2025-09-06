#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');

const ARDUINO_CLI_VERSION = '1.0.4'; // Latest stable version
const BASE_URL = `https://github.com/arduino/arduino-cli/releases/download/v${ARDUINO_CLI_VERSION}`;

const platforms = [
  { name: 'linux', arch: 'Linux_64bit', ext: 'tar.gz', executable: 'arduino-cli' },
  { name: 'darwin', arch: 'macOS_64bit', ext: 'tar.gz', executable: 'arduino-cli' },
  { name: 'win32', arch: 'Windows_64bit', ext: 'zip', executable: 'arduino-cli.exe' }
];

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        // Follow redirect
        return downloadFile(response.headers.location, dest);
      }
      
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
        return;
      }
      
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {}); // Delete the file async
      reject(err);
    });
  });
}

async function extractTarGz(archivePath, extractPath) {
  const { execSync } = require('child_process');
  execSync(`tar -xzf "${archivePath}" -C "${extractPath}" --strip-components=1`);
}

async function extractZip(archivePath, extractPath) {
  const { execSync } = require('child_process');
  execSync(`unzip -j "${archivePath}" -d "${extractPath}"`);
}

async function downloadArduinoCli() {
  console.log(`Downloading Arduino CLI v${ARDUINO_CLI_VERSION}...`);
  
  for (const platform of platforms) {
    const platformDir = path.join(__dirname, platform.name);
    const tempDir = path.join(__dirname, 'temp', platform.name);
    
    // Create directories
    fs.mkdirSync(platformDir, { recursive: true });
    fs.mkdirSync(tempDir, { recursive: true });
    
    const filename = `arduino-cli_${ARDUINO_CLI_VERSION}_${platform.arch}.${platform.ext}`;
    const url = `${BASE_URL}/${filename}`;
    const archivePath = path.join(tempDir, filename);
    
    console.log(`Downloading ${platform.name}...`);
    console.log(`URL: ${url}`);
    
    try {
      await downloadFile(url, archivePath);
      
      console.log(`Extracting ${platform.name}...`);
      
      if (platform.ext === 'tar.gz') {
        await extractTarGz(archivePath, tempDir);
      } else if (platform.ext === 'zip') {
        await extractZip(archivePath, tempDir);
      }
      
      // Move executable to platform directory
      const sourcePath = path.join(tempDir, platform.executable);
      const destPath = path.join(platformDir, platform.executable);
      
      if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, destPath);
        
        // Make executable on Unix platforms
        if (platform.name !== 'win32') {
          fs.chmodSync(destPath, 0o755);
        }
        
        console.log(`✓ ${platform.name} downloaded successfully`);
      } else {
        console.error(`✗ Executable not found for ${platform.name}`);
      }
      
    } catch (error) {
      console.error(`✗ Failed to download ${platform.name}:`, error.message);
    }
  }
  
  // Cleanup temp directory
  fs.rmSync(path.join(__dirname, 'temp'), { recursive: true, force: true });
  
  console.log('Arduino CLI download complete!');
}

// Create placeholder files for platforms (for development)
function createPlaceholders() {
  console.log('Creating placeholder files for development...');
  
  platforms.forEach(platform => {
    const platformDir = path.join(__dirname, platform.name);
    const executablePath = path.join(platformDir, platform.executable);
    
    fs.mkdirSync(platformDir, { recursive: true });
    
    if (!fs.existsSync(executablePath)) {
      const placeholder = platform.name === 'win32' 
        ? '@echo off\\necho Arduino CLI placeholder for development\\necho Please run: node download-arduino-cli.js'
        : '#!/bin/bash\\necho "Arduino CLI placeholder for development"\\necho "Please run: node download-arduino-cli.js"';
      
      fs.writeFileSync(executablePath, placeholder);
      
      if (platform.name !== 'win32') {
        fs.chmodSync(executablePath, 0o755);
      }
    }
  });
  
  console.log('Placeholder files created');
}

if (require.main === module) {
  if (process.argv.includes('--placeholders')) {
    createPlaceholders();
  } else {
    downloadArduinoCli().catch(console.error);
  }
}

module.exports = { downloadArduinoCli, createPlaceholders };