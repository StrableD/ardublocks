import { SerialPort } from 'serialport'
import { ReadlineParser } from '@serialport/parser-readline'
import { EventEmitter } from 'events'
import { SerialPortInfo, SerialMessage } from '../../shared/types'

/**
 * Manages serial communication with Arduino boards
 * Provides Serial Monitor functionality
 */
export class SerialPortManager extends EventEmitter {
  private activePort: SerialPort | null = null
  private parser: ReadlineParser | null = null
  private isMonitoring: boolean = false
  private messageHistory: SerialMessage[] = []
  private maxHistorySize: number = 1000

  constructor() {
    super()
    this.setupEventHandlers()
  }

  /**
   * Richtet Event-Handler ein
   */
  private setupEventHandlers(): void {
    this.on('message', (message: SerialMessage) => {
      this.messageHistory.push(message)
      
      // Limit history size
      if (this.messageHistory.length > this.maxHistorySize) {
        this.messageHistory = this.messageHistory.slice(-this.maxHistorySize)
      }
    })
  }

  /**
   * Lists all available serial ports
   */
  async listPorts(): Promise<SerialPortInfo[]> {
    try {
      const ports = await SerialPort.list()
      
      return ports.map(port => ({
        path: port.path,
        manufacturer: port.manufacturer,
        serialNumber: port.serialNumber,
        pnpId: port.pnpId,
        locationId: port.locationId,
        productId: port.productId,
        vendorId: port.vendorId,
        friendlyName: this.generateFriendlyName(port)
      }))
    } catch (error) {
      console.error('Error listing serial ports:', error)
      return []
    }
  }

  /**
   * Generates a user-friendly name for a port
   */
  private generateFriendlyName(port: any): string {
    if (port.manufacturer && port.manufacturer.toLowerCase().includes('arduino')) {
      return `Arduino (${port.path})`
    }
    
    if (port.manufacturer) {
      return `${port.manufacturer} (${port.path})`
    }
    
    return port.path
  }

  /**
   * Starts serial monitoring of a port
   */
  async startMonitor(portPath: string, baudRate: number = 9600): Promise<boolean> {
    try {
      // Stop previous monitoring
      if (this.isMonitoring) {
        await this.stopMonitor()
      }

      // Open new port
      this.activePort = new SerialPort({
        path: portPath,
        baudRate: baudRate,
        autoOpen: false
      })

      // Create parser for line-wise output
      this.parser = this.activePort.pipe(new ReadlineParser({ delimiter: '\n' }))

      // Event-Handler einrichten
      this.activePort.on('open', () => {
        console.log(`Serial port ${portPath} opened`)
        this.isMonitoring = true
        this.emit('connected', { port: portPath, baudRate })
        
        this.addMessage({
          timestamp: new Date(),
          data: `Connected to ${portPath} @ ${baudRate} baud`,
          type: 'output'
        })
      })

      this.activePort.on('error', (error) => {
        console.error('Serial port error:', error)
        this.emit('error', error)
        
        this.addMessage({
          timestamp: new Date(),
          data: `Error: ${error.message}`,
          type: 'error'
        })
      })

      this.activePort.on('close', () => {
        console.log('Serieller Port geschlossen')
        this.isMonitoring = false
        this.emit('disconnected')
        
        this.addMessage({
          timestamp: new Date(),
          data: 'Connection closed',
          type: 'output'
        })
      })

      // Data handler
      this.parser.on('data', (data: string) => {
        const message: SerialMessage = {
          timestamp: new Date(),
          data: data.trim(),
          type: 'input'
        }
        
        this.addMessage(message)
        this.emit('data', message)
      })

      // Open port
      await new Promise<void>((resolve, reject) => {
        this.activePort!.open((error) => {
          if (error) {
            reject(error)
          } else {
            resolve()
          }
        })
      })

      return true
    } catch (error) {
      console.error('Error starting Serial Monitor:', error)
      return false
    }
  }

  /**
   * Stops serial monitoring
   */
  async stopMonitor(): Promise<boolean> {
    try {
      if (this.activePort && this.activePort.isOpen) {
        await new Promise<void>((resolve) => {
          this.activePort!.close(() => {
            resolve()
          })
        })
      }

      this.activePort = null
      this.parser = null
      this.isMonitoring = false

      return true
    } catch (error) {
      console.error('Error stopping Serial Monitor:', error)
      return false
    }
  }

  /**
   * Sendet Daten an den aktiven Port
   */
  async sendData(data: string): Promise<boolean> {
    try {
      if (!this.activePort || !this.activePort.isOpen) {
        throw new Error('Kein aktiver serieller Port')
      }

      await new Promise<void>((resolve, reject) => {
        this.activePort!.write(data + '\n', (error) => {
          if (error) {
            reject(error)
          } else {
            resolve()
          }
        })
      })

      // Add sent message to history
      this.addMessage({
        timestamp: new Date(),
        data: data,
        type: 'output'
      })

      return true
    } catch (error) {
      console.error('Error sending data:', error)
      return false
    }
  }

  /**
   * Adds a message to history
   */
  private addMessage(message: SerialMessage): void {
    this.emit('message', message)
  }

  /**
   * Returns the message history
   */
  getMessageHistory(): SerialMessage[] {
    return [...this.messageHistory]
  }

  /**
   * Clears the message history
   */
  clearHistory(): void {
    this.messageHistory = []
    this.emit('historyCleared')
  }

  /**
   * Checks if the monitor is active
   */
  isActive(): boolean {
    return this.isMonitoring
  }

  /**
   * Returns the current port
   */
  getCurrentPort(): string | null {
    return this.activePort?.path || null
  }

  /**
   * Cleanup on exit
   */
  async cleanup(): Promise<void> {
    if (this.isMonitoring) {
      await this.stopMonitor()
    }
    console.log('Serial Port Manager Cleanup abgeschlossen')
  }
}
