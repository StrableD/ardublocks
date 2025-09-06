import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { ArduinoManager } from './arduino/ArduinoManager'
import { SerialPortManager } from './serial/SerialPortManager'
import { ProjectManager } from './project/ProjectManager'

// Disable sandbox for development/CI environments
app.commandLine.appendSwitch('no-sandbox')

// Ensure only one instance is running
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    // Someone tried to start a second instance
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

let mainWindow: BrowserWindow | null = null
let arduinoManager: ArduinoManager
let serialPortManager: SerialPortManager
let projectManager: ProjectManager

const isDev = process.env.NODE_ENV === 'development'

/**
 * Creates the main window of the application
 */
function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    show: false,
    icon: join(__dirname, '../../resources/icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: join(__dirname, '../preload/index.js'),
      webSecurity: !isDev,
      sandbox: false // Disable sandbox for development
    },
    titleBarStyle: 'default',
    autoHideMenuBar: !isDev
  })

  // Load the application
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Show the window when it's ready
  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show()
      if (isDev) {
        mainWindow.webContents.openDevTools()
      }
    }
  })

  // Cleanup when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

/**
 * Initializes the manager classes
 */
function initializeManagers(): void {
  arduinoManager = new ArduinoManager()
  serialPortManager = new SerialPortManager()
  projectManager = new ProjectManager()
}

/**
 * Registers all IPC handlers
 */
function registerIpcHandlers(): void {
  // Arduino-related handlers
  ipcMain.handle('arduino:detect-boards', async () => {
    return await arduinoManager.detectBoards()
  })

  ipcMain.handle('arduino:compile-sketch', async (_, code: string, boardType: string) => {
    return await arduinoManager.compileSketch(code, boardType)
  })

  ipcMain.handle('arduino:upload-sketch', async (_, code: string, boardType: string, port: string) => {
    return await arduinoManager.uploadSketch(code, boardType, port)
  })

  // Serial port handlers
  ipcMain.handle('serial:list-ports', async () => {
    return await serialPortManager.listPorts()
  })

  ipcMain.handle('serial:monitor', async (_, port: string, baudRate: number) => {
    return await serialPortManager.startMonitor(port, baudRate)
  })

  ipcMain.handle('serial:stop-monitor', async () => {
    return await serialPortManager.stopMonitor()
  })

  // Project handlers
  ipcMain.handle('project:save', async (_, projectData: any) => {
    const result = await dialog.showSaveDialog(mainWindow!, {
      filters: [{ name: 'ArduBlocks Project', extensions: ['abp'] }],
      defaultPath: 'Untitled.abp'
    })
    
    if (!result.canceled && result.filePath) {
      return await projectManager.saveProject(result.filePath, projectData)
    }
    return false
  })

  ipcMain.handle('project:load', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      filters: [{ name: 'ArduBlocks Project', extensions: ['abp'] }],
      properties: ['openFile']
    })
    
    if (!result.canceled && result.filePaths.length > 0) {
      return await projectManager.loadProject(result.filePaths[0])
    }
    return null
  })

  // General system handlers
  ipcMain.handle('app:get-version', () => {
    return app.getVersion()
  })

  ipcMain.handle('app:show-message-box', async (_, options: any) => {
    const result = await dialog.showMessageBox(mainWindow!, options)
    return result
  })
}

// App event handlers
app.whenReady().then(() => {
  initializeManagers()
  registerIpcHandlers()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', async () => {
  // Cleanup before exiting
  if (serialPortManager) {
    await serialPortManager.cleanup()
  }
  if (arduinoManager) {
    await arduinoManager.cleanup()
  }
})

// Behandle Uncaught Exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error)
  if (mainWindow) {
    dialog.showErrorBox('Unexpected Error', error.message)
  }
})

export { mainWindow }
