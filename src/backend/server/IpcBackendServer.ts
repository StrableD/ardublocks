import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { randomUUID } from 'crypto';
import CliArduinoGrpcClient from '@/backend/link/CliArduinoGrpcClient';
import type { InitRequest, CompileRequest, UploadRequest, OpenSerialRequest, SendSerialRequest, UpdateBaudRateRequest } from './types';
import type { ApiResponse } from '@/shared/types/electron';
import { DeviceServer } from './DeviceServer';
import { logger } from '@/backend/logger';

/**
 * IPC handler for Electron main process.
 * Provides IPC channels for communication between renderer and main process.
 */
export class IpcBackendServer {
    private arduinoService: CliArduinoGrpcClient;
    private mainWindow: Electron.BrowserWindow | null = null;
    private deviceServer = DeviceServer.getInstance();

    constructor() {
        this.arduinoService = new CliArduinoGrpcClient();
        this.setupIpcHandlers();
        this.setupArduinoEventHandlers();
    }

    /**
     * Sets the main window instance for sending events back to the renderer process.
     * @param window - The {@link Electron.BrowserWindow} instance to use for sending events back to the renderer process.
     */
    setMainWindow(window: Electron.BrowserWindow) {
        this.mainWindow = window;
    }

    /**
     * Sets up event handlers for the Arduino service to forward events to the renderer process.
     */
    private setupArduinoEventHandlers() {
        // Forward Arduino service events to renderer process
        this.arduinoService.on('serial-data', (data: string) => {
            if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                this.mainWindow.webContents.send('arduino:serial-data', data);
            }
        });

        this.arduinoService.on('error', (payload: unknown) => {
            logger.error('Arduino service emitted error event', { payload });
            if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                this.mainWindow.webContents.send('arduino:error', payload);
            }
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
            operation,
        };
    }

    private errorResponse(requestId: string, operation: string, error: unknown): ApiResponse {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.error('IPC operation failed', {
            requestId,
            operation,
            error: errorMessage,
            stack: error instanceof Error ? error.stack : undefined,
        });
        return {
            success: false,
            error: errorMessage,
            requestId,
            timestamp: Date.now(),
            operation,
        };
    }

    /**
     * Sets up IPC handlers for various Arduino service operations such as initialization, compilation, uploading, and serial communication.
     */
    private setupIpcHandlers() {
        const registerHandler = <TRequest, TResponse>(
            channel: string,
            operation: string,
            handler: (_event: IpcMainInvokeEvent, request: TRequest) => Promise<TResponse> | TResponse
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
        };

        registerHandler<InitRequest, void>('arduino:init', 'init', async (_event, request) => {
            await this.arduinoService.init({
                serialPort: request.serialPort || '',
                baudRate: request.baudRate || 9600,
            });
        });

        registerHandler<void, boolean>('arduino:ready', 'ready', async () => this.arduinoService.isReady());
        registerHandler<void, string>('arduino:version', 'version', async () => this.arduinoService.getVersion());
        registerHandler<void, unknown>('arduino:boards', 'boards', async () => this.arduinoService.listBoards());

        registerHandler<{ platform_id: string }, void>('arduino:install-platform', 'install-platform', async (_event, request) => {
            await this.arduinoService.installPlatform(request.platform_id);
        });

        registerHandler<void, unknown>('arduino:installed-devices', 'installed-devices', async () => this.arduinoService.listInstalledBoards());

        registerHandler<CompileRequest, string>('arduino:compile', 'compile', async (_event, request) => this.arduinoService.compileCode(request.code, request.board));

        registerHandler<UploadRequest, void>('arduino:upload', 'upload', async (_event, request) => {
            await this.arduinoService.uploadCode(request.buildPath, request.board);
        });

        registerHandler<OpenSerialRequest, void>('arduino:serial:open', 'serial-open', async (_event, request) => {
            await this.arduinoService.openSerial(
                data => {
                    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                        this.mainWindow.webContents.send('arduino:serial-data', data);
                    }
                },
                { serialPort: request.serialPort, baudRate: request.baudRate }
            );
        });

        registerHandler<void, void>('arduino:serial:close', 'serial-close', async () => {
            await this.arduinoService.closeSerial();
        });

        registerHandler<SendSerialRequest, void>('arduino:serial:send', 'serial-send', async (_event, request) => {
            await this.arduinoService.sendSerial(request.data);
        });

        registerHandler<void, boolean>('arduino:serial:status', 'serial-status', async () => this.arduinoService.isSerialOpen());

        registerHandler<UpdateBaudRateRequest, void>('arduino:serial:baudrate', 'serial-baudrate', async (_event, request) => {
            await this.arduinoService.updateBaudRate(request.baudRate);
        });

        registerHandler<void, unknown>('arduino:devices', 'devices', async () => {
            const devices = await this.deviceServer.getLoadedDevices();
            if (!devices || devices.length === 0) {
                throw new Error('No devices loaded');
            }
            return devices;
        });

        registerHandler<{ fqbn: string }, unknown>('arduino:device', 'device', async (_event, request) => {
            const device = await this.deviceServer.getDeviceByFQBN(request.fqbn);
            if (!device) {
                throw new Error(`Device with FQBN ${request.fqbn} not found`);
            }
            return device;
        });
    }

    /**
     * Cleans up resources used by the IPC backend server, including stopping the Arduino service and removing IPC listeners.
     */
    async cleanup() {
        console.log('Cleaning up IPC backend server...');

        // Cleanup Arduino service (stop daemon)
        if (this.arduinoService) {
            await this.arduinoService.cleanup();
        }

        // Remove IPC listeners
        ipcMain.removeAllListeners();
    }
}
