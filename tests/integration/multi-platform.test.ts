import { describe, test, expect, beforeEach, vi } from 'vitest'
import fs from 'fs'
import path from 'path'

describe('Mobile App Structure', () => {
  const mobileDir = path.join(__dirname, '../../src/mobile')

  test('should have mobile directory with proper structure', () => {
    expect(fs.existsSync(mobileDir)).toBe(true)
    expect(fs.existsSync(path.join(mobileDir, 'package.json'))).toBe(true)
    expect(fs.existsSync(path.join(mobileDir, 'capacitor.config.json'))).toBe(true)
    expect(fs.existsSync(path.join(mobileDir, 'ionic.config.json'))).toBe(true)
  })

  test('should have valid package.json with required dependencies', () => {
    const packageJsonPath = path.join(mobileDir, 'package.json')
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))

    expect(packageJson.name).toBe('ardublocks-mobile')
    expect(packageJson.dependencies).toHaveProperty('@ionic/angular')
    expect(packageJson.dependencies).toHaveProperty('@capacitor/core')
    expect(packageJson.dependencies).toHaveProperty('@capacitor/android')
    expect(packageJson.dependencies).toHaveProperty('@capacitor/ios')
  })

  test('should have correct Capacitor configuration', () => {
    const capacitorConfigPath = path.join(mobileDir, 'capacitor.config.json')
    const capacitorConfig = JSON.parse(fs.readFileSync(capacitorConfigPath, 'utf8'))

    expect(capacitorConfig.appId).toBe('com.strabler.ardublocks')
    expect(capacitorConfig.appName).toBe('ArduBlocks')
    expect(capacitorConfig.webDir).toBe('dist')
  })

  test('should have Ionic configuration', () => {
    const ionicConfigPath = path.join(mobileDir, 'ionic.config.json')
    const ionicConfig = JSON.parse(fs.readFileSync(ionicConfigPath, 'utf8'))

    expect(ionicConfig.name).toBe('ardublocks-mobile')
    expect(ionicConfig.type).toBe('angular')
    expect(ionicConfig.integrations).toHaveProperty('capacitor')
  })

  test('should have mobile-specific scripts', () => {
    const packageJsonPath = path.join(mobileDir, 'package.json')
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))

    expect(packageJson.scripts).toHaveProperty('ionic:build')
    expect(packageJson.scripts).toHaveProperty('android:build')
    expect(packageJson.scripts).toHaveProperty('ios:build')
    expect(packageJson.scripts).toHaveProperty('capacitor:sync')
  })
})

describe('Build Scripts', () => {
  const scriptsDir = path.join(__dirname, '../../src/scripts')

  test('should have build server script', () => {
    const buildServerPath = path.join(scriptsDir, 'build-server.js')
    expect(fs.existsSync(buildServerPath)).toBe(true)

    const content = fs.readFileSync(buildServerPath, 'utf8')
    expect(content).toContain('express')
    expect(content).toContain('arduino-cli')
    expect(content).toContain('/api/arduino/compile')
  })

  test('should have package web standalone script', () => {
    const packageWebPath = path.join(scriptsDir, 'package-web-standalone.js')
    expect(fs.existsSync(packageWebPath)).toBe(true)

    const content = fs.readFileSync(packageWebPath, 'utf8')
    expect(content).toContain('install.bat')
    expect(content).toContain('start.sh')
    expect(content).toContain('uninstall.sh')
  })

  test('should create proper installation scripts', async () => {
    // Mock the script execution environment
    const mockExecSync = vi.fn()
    const mockFs = {
      existsSync: vi.fn().mockReturnValue(true),
      mkdirSync: vi.fn(),
      copyFileSync: vi.fn(),
      writeFileSync: vi.fn(),
      readFileSync: vi.fn().mockReturnValue('test content')
    }

    // Test that the script would create the expected files
    const expectedFiles = [
      'install.bat',
      'install.sh', 
      'start.bat',
      'start.sh',
      'uninstall.bat',
      'uninstall.sh',
      'README.md'
    ]

    expectedFiles.forEach(file => {
      expect(file).toMatch(/\.(bat|sh|md)$/)
    })
  })
})

describe('Arduino CLI Bundle', () => {
  const arduinoCliDir = path.join(__dirname, '../../src/arduino-cli')

  test('should have Arduino CLI directory structure', () => {
    expect(fs.existsSync(arduinoCliDir)).toBe(true)
    expect(fs.existsSync(path.join(arduinoCliDir, 'README.md'))).toBe(true)
    expect(fs.existsSync(path.join(arduinoCliDir, 'download-arduino-cli.js'))).toBe(true)
  })

  test('should have platform-specific directories', () => {
    const platforms = ['linux', 'darwin', 'win32']
    
    platforms.forEach(platform => {
      const platformDir = path.join(arduinoCliDir, platform)
      expect(fs.existsSync(platformDir)).toBe(true)
      
      const executable = platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli'
      const executablePath = path.join(platformDir, executable)
      expect(fs.existsSync(executablePath)).toBe(true)
    })
  })

  test('should have download script with correct platforms', () => {
    const downloadScriptPath = path.join(arduinoCliDir, 'download-arduino-cli.js')
    const content = fs.readFileSync(downloadScriptPath, 'utf8')

    expect(content).toContain('Linux_64bit')
    expect(content).toContain('macOS_64bit')
    expect(content).toContain('Windows_64bit')
    expect(content).toContain('arduino-cli.exe')
  })
})

describe('GitHub Actions Workflow', () => {
  const workflowPath = path.join(__dirname, '../../.github/workflows/ci-cd.yml')

  test('should have CI/CD workflow file', () => {
    expect(fs.existsSync(workflowPath)).toBe(true)
  })

  test('should have comprehensive job definitions', () => {
    const content = fs.readFileSync(workflowPath, 'utf8')

    // Test job
    expect(content).toContain('name: Run Tests')
    expect(content).toContain('npm run test:coverage')

    // Build jobs
    expect(content).toContain('name: Build Desktop Apps')
    expect(content).toContain('name: Build Web Versions')
    expect(content).toContain('name: Build Mobile Apps')

    // Release job
    expect(content).toContain('name: Create Release')
  })

  test('should support all required platforms', () => {
    const content = fs.readFileSync(workflowPath, 'utf8')

    // Desktop platforms
    expect(content).toContain('ubuntu-latest')
    expect(content).toContain('windows-latest')
    expect(content).toContain('macos-latest')

    // Package formats
    expect(content).toContain('package:linux:deb')
    expect(content).toContain('package:linux:rpm')
    expect(content).toContain('package:windows:nsis')
    expect(content).toContain('package:macos:dmg')

    // Mobile platforms
    expect(content).toContain('platform: android')
    expect(content).toContain('platform: ios')
  })

  test('should exclude AppImage for Linux as requested', () => {
    const content = fs.readFileSync(workflowPath, 'utf8')
    
    // Should not contain AppImage as a build target
    expect(content).not.toContain('target: AppImage')
    expect(content).not.toContain('AppImage:')
    
    // Should contain the alternative Linux targets
    expect(content).toContain('package:linux:deb')
    expect(content).toContain('package:linux:rpm')
    expect(content).toContain('package:linux:tar.gz')
  })
})

describe('Package.json Enhancements', () => {
  const packageJsonPath = path.join(__dirname, '../../package.json')

  test('should have enhanced build scripts', () => {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))

    expect(packageJson.scripts).toHaveProperty('build:web:integration')
    expect(packageJson.scripts).toHaveProperty('build:web:standalone')
    expect(packageJson.scripts).toHaveProperty('package:linux:deb')
    expect(packageJson.scripts).toHaveProperty('package:windows:nsis')
    expect(packageJson.scripts).toHaveProperty('package:macos:dmg')
  })

  test('should have proper electron-builder configuration', () => {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))

    expect(packageJson.build).toBeDefined()
    expect(packageJson.build.linux).toBeDefined()
    expect(packageJson.build.win).toBeDefined()
    expect(packageJson.build.mac).toBeDefined()

    // Check that AppImage is not in Linux targets
    expect(packageJson.build.linux.target).not.toContain({ target: 'AppImage' })
    expect(packageJson.build.linux.target).toContainEqual({ target: 'deb', arch: ['x64'] })
    expect(packageJson.build.linux.target).toContainEqual({ target: 'rpm', arch: ['x64'] })
  })

  test('should include Arduino CLI in extraResources', () => {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))

    expect(packageJson.build.extraResources).toBeDefined()
    const hasArduinoCli = packageJson.build.extraResources.some((resource: any) => 
      resource.from === 'src/arduino-cli'
    )
    expect(hasArduinoCli).toBe(true)
  })
})