import { app, BrowserWindow } from 'electron';
import * as path from 'path';
import { IpcBackendServer } from './server';

let mainWindow: BrowserWindow | null = null;
let backendServer: IpcBackendServer | null = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
        },
    });

    // Initialize backend IPC server
    backendServer = new IpcBackendServer();
    backendServer.setMainWindow(mainWindow);

    // Load the app from the bundled renderer output
    mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', async () => {
    if (process.platform !== 'darwin') {
        if (backendServer) {
            await backendServer.cleanup();
        }
        app.quit();
    }
});

app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
});

// Handle app termination
process.on('SIGTERM', async () => {
    if (backendServer) {
        await backendServer.cleanup();
    }
    app.quit();
});

// Handle before-quit event to ensure cleanup happens
app.on('before-quit', async (event) => {
    if (backendServer) {
        event.preventDefault();
        await backendServer.cleanup();
        backendServer = null;
        app.quit();
    }
});
