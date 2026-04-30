import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { randomUUID } from 'crypto';
import type { ApiResponse } from '@/contracts/types/electron';
import { logger } from '@/features/logging/logger';
import { Server } from './Server';
import { BackendEvent } from '../../arduino-cli/types';

/**
 * IPC handler for Electron main process.
 * Provides IPC channels for communication between renderer and main process.
 */
export class IpcServer extends Server {
    private mainWindow: Electron.BrowserWindow | null = null;
    private channels: string[] = [];

    constructor() {
        super();
        this.setupIpcHandlers();
        this.setupArduinoEventHandlers();
    }

    /**
     * Sets the main window instance for sending events back to the renderer process.
     * @param window - The {@link Electron.BrowserWindow} instance to use for sending events back to the renderer process.
     */
    private setMainWindow(window: Electron.BrowserWindow) {
        this.mainWindow = window;
    }

    /**
     * Sets up event handlers for the Arduino service to forward events to the renderer process.
     */
    private setupArduinoEventHandlers() {
        // Forward Arduino service events to renderer process
        this.arduinoServer.on('serial-data', (data: string) => {
            this.handleBackendEvent({ type: 'serial-data', data });
        });

        this.arduinoServer.on('error', (payload: unknown) => {
            logger.error('Arduino service emitted error event', { payload });
            this.handleBackendEvent({ type: 'error', data: payload });
        });
    }

    private extractRequestId(request: unknown): string {
        if (request && typeof request === 'object' && 'requestId' in request) {
            const candidate = (request as { requestId?: unknown }).requestId;
            if (typeof candidate === 'string' && candidate.length > 0) {
                return candidate;
            }
        }
        return randomUUID();
    }

    private successResponse<T>(requestId: string, operation: string, data?: T): ApiResponse<T> {
        return {
            success: true,
            data,
            requestId,
            timestamp: Date.now(),
            operation
        };
    }

    private errorResponse(requestId: string, operation: string, error: unknown): ApiResponse {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.error('IPC operation failed', {
            requestId,
            operation,
            error: errorMessage,
            stack: error instanceof Error ? error.stack : undefined
        });
        return {
            success: false,
            error: errorMessage,
            requestId,
            timestamp: Date.now(),
            operation
        };
    }

    protected handleBackendEvent(event: BackendEvent): void {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
            this.mainWindow.webContents.send(`arduino:${event.type}`, event.data);
        }
    }

    /**
     * Sets up IPC handlers for various Arduino service operations such as initialization, compilation, uploading, and serial communication.
     */
    private setupIpcHandlers() {
        const registerHandler = <TRequest, TResponse>(
            channel: string,
            operation: string,
            handler: (event: IpcMainInvokeEvent, request: TRequest) => Promise<TResponse> | TResponse
        ) => {
            ipcMain.handle(channel, async (event: IpcMainInvokeEvent, request: TRequest) => {
                const requestId = this.extractRequestId(request);
                try {
                    const data = await handler(event, request);
                    logger.info('IPC operation succeeded', { requestId, operation, channel });
                    return this.successResponse(requestId, operation, data);
                } catch (error) {
                    return this.errorResponse(requestId, operation, error);
                }
            });
            this.channels.push(channel);
        };

        for (const [namespace, routes] of Object.entries(this.Routes)) {
            routes.forEach(route => {
                const channel = `api:${namespace}:${route.name}`;
                registerHandler(channel, `${namespace}-${route.name}`, route.handler);
            });
        }
    }

    async start(mainWindow: Electron.BrowserWindow) {
        this.setMainWindow(mainWindow);
        logger.info('IPC backend server started and IPC handlers registered');
    }

    /**
     * Cleans up resources used by the IPC backend server, including stopping the Arduino service and removing IPC listeners.
     */
    async stop() {
        logger.info('Cleaning up IPC backend server...');

        // Cleanup Arduino service (stop daemon)
        this.arduinoServer.cleanup().catch(err => {
            logger.error('Error cleaning up Arduino service:', err);
        });

        // Remove IPC handlers
        this.channels.forEach(channel => {
            ipcMain.removeHandler(channel);
        });
        this.channels = [];

        logger.info('IPC backend server cleanup complete.');
    }
}
