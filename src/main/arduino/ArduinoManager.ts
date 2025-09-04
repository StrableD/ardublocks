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
    // Try various possible paths for Arduino CLI
    const possiblePaths = [
      'arduino-cli', // Globaler PATH
      join(__dirname, '../../tools/arduino-cli'),
      join(process.cwd(), 'tools', 'arduino-cli'),
      '/usr/local/bin/arduino-cli',
      '/usr/bin/arduino-cli'
    ]

    // TODO: Implementiere eine richtige Erkennung
    return 'arduino-cli'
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
      
      // Aktualisiere Board-Index
      await this.runArduinoCommand(['core', 'update-index'])
      
      // Install Arduino AVR Boards (for Uno, Nano, etc.)
      await this.runArduinoCommand(['core', 'install', 'arduino:avr'])
      
      this.isInitialized = true
      console.log('Arduino CLI successfully initialized')
    } catch (error) {
      console.error('Error during Arduino CLI initialization:', error)
      this.isInitialized = false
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
