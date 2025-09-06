/**
 * Desktop Arduino Manager - Full Arduino CLI integration for Electron apps
 */

import { BaseArduinoManager, ArduinoCompileResult, ArduinoUploadResult, ArduinoBoard, ArduinoLibrary, ArduinoCore } from './ArduinoPlatform'
import { ArduinoManager } from '../../main/arduino/ArduinoManager'

export class DesktopArduinoManager extends BaseArduinoManager {
  private arduinoManager: ArduinoManager

  constructor() {
    super()
    this.arduinoManager = new ArduinoManager()
  }

  async detectBoards(): Promise<ArduinoBoard[]> {
    return await this.arduinoManager.detectBoards()
  }

  async compileSketch(code: string, board: string): Promise<ArduinoCompileResult> {
    const result = await this.arduinoManager.compileSketch(code, board)
    return {
      success: result.success,
      output: result.output,
      hexFile: result.hexFile,
      error: result.error
    }
  }

  async uploadSketch(code: string, board: string, port: string): Promise<ArduinoUploadResult> {
    const result = await this.arduinoManager.uploadSketch(code, board, port)
    return {
      success: result.success,
      output: result.output,
      error: result.error
    }
  }

  async installLibrary(library: string): Promise<boolean> {
    return await this.arduinoManager.installLibrary(library)
  }

  async searchLibraries(query: string): Promise<ArduinoLibrary[]> {
    return await this.arduinoManager.searchLibraries(query)
  }

  async getInstalledCores(): Promise<ArduinoCore[]> {
    const coreIds = await this.arduinoManager.getInstalledCores()
    return coreIds.map(id => ({
      id,
      name: id,
      version: 'unknown',
      boards: []
    }))
  }

  async getBoardDetails(fqbn: string): Promise<any> {
    return await this.arduinoManager.getBoardDetails(fqbn)
  }

  async verifyInstallation(): Promise<{isWorking: boolean, version?: string, error?: string}> {
    return await this.arduinoManager.verifyInstallation()
  }

  /**
   * Desktop-specific methods
   */
  async installBoardCore(core: string): Promise<boolean> {
    return await this.arduinoManager.installBoardCore(core)
  }

  async cleanup(): Promise<void> {
    return await this.arduinoManager.cleanup()
  }
}