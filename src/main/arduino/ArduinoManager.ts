import { spawn, ChildProcess } from 'child_process'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { app } from 'electron'
import { ArduinoBoard, CompileResult, UploadResult } from '../../shared/types'

/**
 * Manages Arduino boards, compilation and upload
 * Uses Arduino CLI for communication with Arduino hardware
 */
export class ArduinoManager {
  private arduinoCliPath: string
  private sketchDir: string
  private configFile: string
  private isInitialized: boolean = false

  constructor() {
    // Determine the path for Arduino CLI and working files
    const userDataPath = app.getPath('userData')
    this.sketchDir = join(userDataPath, 'sketches')
    this.configFile = join(userDataPath, 'arduino-cli.yaml')
    this.arduinoCliPath = this.findArduinoCli()

    this.initializeArduinoCli()
  }

  /**
   * Findet den Arduino CLI Pfad
   */
  private findArduinoCli(): string {
    // First try bundled Arduino CLI
    const platform = process.platform;
    const executable = platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli';
    
    // Bundled CLI paths (for different build contexts)
    const bundledPaths = [
      // Development context
      join(__dirname, '../../../src/arduino-cli', platform, executable),
      // Built electron app context
      join(process.resourcesPath, 'arduino-cli', platform, executable),
      // Standalone context
      join(process.cwd(), 'src/arduino-cli', platform, executable),
    ];
    
    // Check bundled paths first
    for (const path of bundledPaths) {
      if (existsSync(path)) {
        console.log(`Found bundled Arduino CLI at: ${path}`);
        return path;
      }
    }
    
    // Fallback to system-installed Arduino CLI
    const systemPaths = [
      'arduino-cli', // Global PATH
      '/usr/local/bin/arduino-cli',
      '/usr/bin/arduino-cli',
      '/opt/homebrew/bin/arduino-cli', // macOS Homebrew ARM
      'C:\\Program Files\\Arduino CLI\\arduino-cli.exe', // Windows default
    ];
    
    console.log('Bundled Arduino CLI not found, trying system paths...');
    
    // For now, return the first system path as fallback
    // TODO: Actually test if the CLI exists and works
    return systemPaths[0];
  }

  /**
   * Initializes Arduino CLI
   */
  private async initializeArduinoCli(): Promise<void> {
    try {
      // Create directories if they don't exist
      if (!existsSync(this.sketchDir)) {
        mkdirSync(this.sketchDir, { recursive: true })
      }

      // Initialize Arduino CLI configuration
      await this.runArduinoCommand(['config', 'init', '--dest-file', this.configFile])
      
      // Update Board-Index
      await this.runArduinoCommand(['core', 'update-index'])
      
      // Install essential Arduino cores
      await this.installEssentialCores()
      
      this.isInitialized = true
      console.log('Arduino CLI successfully initialized')
    } catch (error) {
      console.error('Error during Arduino CLI initialization:', error)
      this.isInitialized = false
    }
  }

  /**
   * Install essential Arduino cores for basic functionality
   */
  private async installEssentialCores(): Promise<void> {
    const essentialCores = [
      'arduino:avr',        // Arduino Uno, Nano, Pro Mini, etc.
      'arduino:megaavr',    // Arduino Uno WiFi Rev2, Nano Every
    ];

    for (const core of essentialCores) {
      try {
        console.log(`Installing core: ${core}`)
        await this.runArduinoCommand(['core', 'install', core])
        console.log(`✓ Core ${core} installed successfully`)
      } catch (error) {
        console.warn(`Failed to install core ${core}:`, error)
        // Continue with other cores even if one fails
      }
    }
  }

  /**
   * Install additional board core
   */
  async installBoardCore(core: string): Promise<boolean> {
    try {
      await this.runArduinoCommand(['core', 'install', core])
      console.log(`Core ${core} installed successfully`)
      return true
    } catch (error) {
      console.error(`Failed to install core ${core}:`, error)
      return false
    }
  }

  /**
   * List installed cores
   */
  async getInstalledCores(): Promise<string[]> {
    try {
      const output = await this.runArduinoCommand(['core', 'list'])
      const lines = output.split('\n').filter(line => line.trim() && !line.startsWith('ID'))
      return lines.map(line => {
        const parts = line.split(/\s+/)
        return parts[0] // Core ID
      }).filter(id => id && id !== 'ID')
    } catch (error) {
      console.error('Error listing cores:', error)
      return []
    }
  }

  /**
   * Install Arduino library
   */
  async installLibrary(library: string): Promise<boolean> {
    try {
      await this.runArduinoCommand(['lib', 'install', library])
      console.log(`Library ${library} installed successfully`)
      return true
    } catch (error) {
      console.error(`Failed to install library ${library}:`, error)
      return false
    }
  }

  /**
   * Search for Arduino libraries
   */
  async searchLibraries(query: string): Promise<Array<{name: string, version: string, description: string}>> {
    try {
      const output = await this.runArduinoCommand(['lib', 'search', query, '--format', 'json'])
      const result = JSON.parse(output)
      
      if (result.libraries && Array.isArray(result.libraries)) {
        return result.libraries.map((lib: any) => ({
          name: lib.name,
          version: lib.latest?.version || 'unknown',
          description: lib.description || ''
        }))
      }
      
      return []
    } catch (error) {
      console.error('Error searching libraries:', error)
      return []
    }
  }

  /**
   * Get board configuration details
   */
  async getBoardDetails(fqbn: string): Promise<any> {
    try {
      const output = await this.runArduinoCommand(['board', 'details', '--fqbn', fqbn, '--format', 'json'])
      return JSON.parse(output)
    } catch (error) {
      console.error(`Error getting board details for ${fqbn}:`, error)
      return null
    }
  }

  /**
   * Verify Arduino CLI installation and functionality
   */
  async verifyInstallation(): Promise<{isWorking: boolean, version?: string, error?: string}> {
    try {
      const output = await this.runArduinoCommand(['version'])
      const versionMatch = output.match(/arduino-cli\s+version\s+([^\s]+)/)
      
      return {
        isWorking: true,
        version: versionMatch ? versionMatch[1] : 'unknown'
      }
    } catch (error) {
      return {
        isWorking: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Executes an Arduino CLI command
   */
  private async runArduinoCommand(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const process = spawn(this.arduinoCliPath, [...args, '--config-file', this.configFile], {
        stdio: ['pipe', 'pipe', 'pipe']
      })

      let stdout = ''
      let stderr = ''

      process.stdout.on('data', (data) => {
        stdout += data.toString()
      })

      process.stderr.on('data', (data) => {
        stderr += data.toString()
      })

      process.on('close', (code) => {
        if (code === 0) {
          resolve(stdout)
        } else {
          reject(new Error(`Arduino CLI error (Code ${code}): ${stderr}`))
        }
      })

      process.on('error', (error) => {
        reject(new Error(`Arduino CLI could not be started: ${error.message}`))
      })
    })
  }

  /**
   * Detect available Arduino boards
   */
  async detectBoards(): Promise<ArduinoBoard[]> {
    try {
      if (!this.isInitialized) {
        throw new Error('Arduino CLI not initialized')
      }

      // List available ports
      const portOutput = await this.runArduinoCommand(['board', 'list', '--format', 'json'])
      const ports = JSON.parse(portOutput)

      const boards: ArduinoBoard[] = []

      for (const port of ports) {
        if (port.matching_boards && port.matching_boards.length > 0) {
          for (const board of port.matching_boards) {
            boards.push({
              name: board.name,
              fqbn: board.fqbn,
              port: port.address,
              protocol: port.protocol,
              properties: port.properties || {}
            })
          }
        }
      }

      // Add common boards even if they are not connected
      const commonBoards = [
        { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' },
        { name: 'Arduino Nano', fqbn: 'arduino:avr:nano' },
        { name: 'Arduino Leonardo', fqbn: 'arduino:avr:leonardo' },
        { name: 'Arduino Mega 2560', fqbn: 'arduino:avr:mega' }
      ]

      for (const commonBoard of commonBoards) {
        if (!boards.find(b => b.fqbn === commonBoard.fqbn)) {
          boards.push(commonBoard)
        }
      }

      return boards
    } catch (error) {
      console.error('Error detecting boards:', error)
      return []
    }
  }

  /**
   * Compiles an Arduino sketch
   */
  async compileSketch(code: string, boardFqbn: string): Promise<CompileResult> {
    try {
      if (!this.isInitialized) {
        throw new Error('Arduino CLI not initialized')
      }

      // Create a temporary sketch
      const sketchName = `temp_sketch_${Date.now()}`
      const sketchPath = join(this.sketchDir, sketchName)
      const sketchFile = join(sketchPath, `${sketchName}.ino`)

      // Create directory
      if (!existsSync(sketchPath)) {
        mkdirSync(sketchPath, { recursive: true })
      }

      // Write code to file
      writeFileSync(sketchFile, code, 'utf8')

      // Compile sketch
      const output = await this.runArduinoCommand([
        'compile',
        '--fqbn', boardFqbn,
        '--build-path', join(sketchPath, 'build'),
        sketchPath
      ])

      const hexFile = join(sketchPath, 'build', `${sketchName}.ino.hex`)

      return {
        success: true,
        output: output,
        hexFile: existsSync(hexFile) ? hexFile : undefined
      }
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Uploads a compiled sketch to an Arduino board
   */
  async uploadSketch(code: string, boardFqbn: string, port: string): Promise<UploadResult> {
    try {
      // Compile first
      const compileResult = await this.compileSketch(code, boardFqbn)
      if (!compileResult.success) {
        return {
          success: false,
          output: compileResult.output,
          error: compileResult.error
        }
      }

      // Then upload
      const sketchName = `temp_sketch_${Date.now()}`
      const sketchPath = join(this.sketchDir, sketchName)
      const sketchFile = join(sketchPath, `${sketchName}.ino`)

      // Create sketch file
      if (!existsSync(sketchPath)) {
        mkdirSync(sketchPath, { recursive: true })
      }
      writeFileSync(sketchFile, code, 'utf8')

      // Upload
      const output = await this.runArduinoCommand([
        'upload',
        '--fqbn', boardFqbn,
        '--port', port,
        sketchPath
      ])

      return {
        success: true,
        output: output
      }
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Cleanup when exiting the application
   */
  async cleanup(): Promise<void> {
    // Temporary files can be deleted here
    console.log('Arduino Manager Cleanup abgeschlossen')
  }
}
