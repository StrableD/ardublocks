/**
 * Main entry point for the Electron desktop application.
 * Manages the Electron lifecycle, BrowserWindow creation, IPC server startup, and error handling.
 */
import path from 'node:path';
import { createIpcServer } from '@ardublocks/link/backend';
import { logger } from '@ardublocks/logging/backend';
import { app, BrowserWindow } from 'electron';

let mainWindow: BrowserWindow | undefined;
let servers: Awaited<ReturnType<typeof createIpcServer>> | undefined;

/**
 * Global error handlers to catch uncaught exceptions and unhandled promise rejections.
 * These prevent silent crashes and ensure all errors are logged.
 */
process.on('uncaughtException', error => {
    logger.error('Uncaught exception', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
    });

    // In production, attempt a graceful shutdown before forcing exit
    if (process.env.NODE_ENV === 'production') {
        logger.error('Uncaught exception in production; attempting graceful shutdown before exit');

        // Force exit if graceful shutdown takes too long or hangs
        const forceExitTimeout = setTimeout(() => {
            logger.error('Graceful shutdown timed out after uncaught exception; forcing process exit');
            process.exit(1);
        }, 10000);

        // Once Electron is actually quitting, cancel the forced-exit timeout
        app.once('will-quit', () => {
            clearTimeout(forceExitTimeout);
        });

        // Trigger normal Electron shutdown flow (before-quit/window-all-closed handlers)
        app.quit();
    }
});

process.on('unhandledRejection', reason => {
    logger.error('Unhandled promise rejection', {
        error: reason instanceof Error ? reason.message : String(reason),
        stack: reason instanceof Error ? reason.stack : undefined
    });
    // Don't exit on unhandled rejection, but ensure it's logged
});

/**
 * Creates the main application window for electron and initializes the backend IPC server.
 *
 * @returns {Promise<void>} Resolves when the window is created and servers are initialized.
 */
async function createWindow(): Promise<void> {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    // Initialize backend IPC server
    servers = await createIpcServer(mainWindow);

    // In development, allow loading a renderer dev server URL.
    const rendererUrl = process.env.ELECTRON_RENDERER_URL;
    if (rendererUrl) {
        mainWindow.loadURL(rendererUrl);
    } else {
        // Load the app from the bundled renderer output.
        mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));
    }

    if (process.env.NODE_ENV === 'development') {
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    }

    mainWindow.on('closed', () => {
        mainWindow = undefined;
    });
}

app.whenReady().then(() => createWindow());

/**
 * Handle all windows closed event. On macOS, it's common for applications to stay active until the user quits explicitly with Cmd + Q.
 */
app.on('window-all-closed', async () => {
    if (process.platform !== 'darwin') {
        if (servers) {
            await Promise.all(Object.values(servers).map(server => server.stop()));
        }
        app.quit();
    }
});

/**
 * Re-create the window when the app is activated (e.g., clicking the dock icon on macOS) and there are no open windows.
 */
app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
});

/**
 * Handle before-quit event to ensure cleanup happens
 */
app.on('before-quit', async event => {
    if (servers) {
        event.preventDefault();
        await Promise.all(Object.values(servers).map(server => server.stop()));
        servers = undefined;
    }
    app.quit();
});
