/**
 * Shared type definitions between Main and Renderer Process
 */

// Arduino-related types
export interface ArduinoBoard {
  name: string
  fqbn: string
  port?: string
  protocol?: string
  properties?: Record<string, string>
}

export interface CompileResult {
  success: boolean
  output: string
  error?: string
  hexFile?: string
}

export interface UploadResult {
  success: boolean
  output: string
  error?: string
}

// Serial Port Types
export interface SerialPortInfo {
  path: string
  manufacturer?: string
  serialNumber?: string
  pnpId?: string
  locationId?: string
  productId?: string
  vendorId?: string
  friendlyName: string
}

export interface SerialMessage {
  timestamp: Date
  data: string
  type: 'input' | 'output' | 'error'
}

// Project Types
export interface ProjectData {
  name: string
  version: string
  description?: string
  createdAt: Date
  lastModified: Date
  blocks: any // Blockly workspace XML
  generatedCode: string
  boardType: string
  metadata: ProjectMetadata
}

export interface ProjectMetadata {
  author?: string
  tags?: string[]
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  estimatedTime?: number // in minutes
  category?: string
  thumbnail?: string // Base64 encoded image
}

// Block-related Types
export interface BlockCategory {
  name: string
  colour: string
  blocks: BlockDefinition[]
}

export interface BlockDefinition {
  type: string
  message0: string
  args0?: BlockArgument[]
  previousStatement?: string | null
  nextStatement?: string | null
  output?: string | null
  colour: number
  tooltip: string
  helpUrl?: string
}

export interface BlockArgument {
  type: string
  name: string
  check?: string | string[]
  options?: Array<[string, string]>
  min?: number
  max?: number
  precision?: number
  value?: any
}

// App Status Types
export interface AppStatus {
  isArduinoReady: boolean
  connectedBoard?: ArduinoBoard
  serialMonitorActive: boolean
  currentProject?: ProjectData
  hasUnsavedChanges: boolean
}

// Theme Types
export type ThemeMode = 'light' | 'dark' | 'auto'

export interface ThemeConfig {
  mode: ThemeMode
  primaryColor: string
  accentColor: string
  customColors?: Record<string, string>
}

// Settings Types
export interface AppSettings {
  theme: ThemeConfig
  language: string
  autoSave: boolean
  autoSaveInterval: number // in seconds
  showLineNumbers: boolean
  wordWrap: boolean
  fontSize: number
  defaultBoardType: string
  defaultBaudRate: number
  enableSerial: boolean
  enableAutoCompile: boolean
}

// Error Types
export interface AppError {
  code: string
  message: string
  details?: string
  timestamp: Date
  severity: 'info' | 'warning' | 'error' | 'critical'
}

// Event-Typen
export interface AppEvent {
  type: string
  data?: any
  timestamp: Date
}

// Utility-Typen
export type Result<T> = {
  success: true
  data: T
} | {
  success: false
  error: string
}

export interface ProgressInfo {
  current: number
  total: number
  message?: string
  percentage: number
}

// Konstanten
export const SUPPORTED_BOARDS = [
  { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' },
  { name: 'Arduino Nano', fqbn: 'arduino:avr:nano' },
  { name: 'Arduino Leonardo', fqbn: 'arduino:avr:leonardo' },
  { name: 'Arduino Mega 2560', fqbn: 'arduino:avr:mega' },
  { name: 'ESP8266', fqbn: 'esp8266:esp8266:generic' },
  { name: 'ESP32', fqbn: 'esp32:esp32:esp32' }
] as const

export const BAUD_RATES = [
  300, 1200, 2400, 4800, 9600, 14400, 19200, 28800, 38400, 57600, 115200
] as const

export const PROJECT_FILE_EXTENSION = '.abp'
export const ARDUINO_FILE_EXTENSION = '.ino'

// Utility-Funktionen
export function createError(code: string, message: string, details?: string): AppError {
  return {
    code,
    message,
    details,
    timestamp: new Date(),
    severity: 'error'
  }
}

export function createProgressInfo(current: number, total: number, message?: string): ProgressInfo {
  return {
    current,
    total,
    message,
    percentage: Math.round((current / total) * 100)
  }
}

export function isValidBoardFqbn(fqbn: string): boolean {
  // Simple validation: must contain at least two colons
  const parts = fqbn.split(':')
  return parts.length >= 3 && parts.every(part => part.length > 0)
}

export function formatTimestamp(date: Date): string {
  return date.toLocaleString('de-DE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

export function sanitizeProjectName(name: string): string {
  // Remove invalid characters for filenames
  return name.replace(/[<>:"/\\|?*]/g, '_').trim()
}
