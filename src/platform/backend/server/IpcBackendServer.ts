import { ipcMain, IpcMainInvokeEvent } from 'electron';
import { randomUUID } from 'crypto';
import CliArduinoGrpcClient from '@/features/link/backend';
import { FileSystemExtensionCatalog } from '@/features/extensions/backend';
import type { InitRequest, CompileRequest, UploadRequest, OpenSerialRequest, SendSerialRequest, UpdateBaudRateRequest } from './types';
import type { ApiResponse } from '@/contracts/types/electron';
import { DeviceServer } from './DeviceServer';
import { logger } from '@/features/logging/logger';

/**
 * IPC handler for Electron main process.
 * Provides IPC channels for communication between renderer and main process.
 */
export class IpcBackendServer {
    private arduinoService: CliArduinoGrpcClient;
    private mainWindow: Electron.BrowserWindow | null = null;
    private deviceServer = DeviceServer.getInstance();
    private extensionCatalog = FileSystemExtensionCatalog.getInstance();
    private channels: string[] = [];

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

        registerHandler('arduino:init', 'init', async (_event, request: InitRequest) => {
            await this.arduinoService.init({
                serialPort: request.serialPort || '',
                baudRate: request.baudRate || 9600
            });
        });

        registerHandler('arduino:ready', 'ready', async () => this.arduinoService.isReady());
        registerHandler('arduino:version', 'version', async () => this.arduinoService.getVersion());
        registerHandler('arduino:boards', 'boards', async () => this.arduinoService.listBoards());

        registerHandler('arduino:install-platform', 'install-platform', async (_event, request: { platform_id: string }) => {
            await this.arduinoService.installPlatform(request.platform_id);
        });

        registerHandler('arduino:installed-devices', 'installed-devices', async () => this.arduinoService.listInstalledBoards());

        registerHandler('arduino:compile', 'compile', async (_event, request: CompileRequest) => this.arduinoService.compileCode(request.code, request.board));

        registerHandler('arduino:upload', 'upload', async (_event, request: UploadRequest) => {
            await this.arduinoService.uploadCode(request.buildPath, request.board);
        });

        registerHandler('arduino:serial:open', 'serial-open', async (_event, request: OpenSerialRequest) => {
            await this.arduinoService.openSerial(
                data => {
                    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                        this.mainWindow.webContents.send('arduino:serial-data', data);
                    }
                },
                { serialPort: request.serialPort, baudRate: request.baudRate }
            );
        });

        registerHandler('arduino:serial:close', 'serial-close', async () => {
            await this.arduinoService.closeSerial();
        });

        registerHandler('arduino:serial:send', 'serial-send', async (_event, request: SendSerialRequest) => {
            await this.arduinoService.sendSerial(request.data);
        });

        registerHandler('arduino:serial:status', 'serial-status', async () => this.arduinoService.isSerialOpen());

        registerHandler('arduino:serial:baudrate', 'serial-baudrate', async (_event, request: UpdateBaudRateRequest) => {
            await this.arduinoService.updateBaudRate(request.baudRate);
        });

        registerHandler('arduino:devices', 'devices', async () => {
            const devices = await this.deviceServer.getLoadedDevices();
            if (!devices || devices.length === 0) {
                throw new Error('No devices loaded');
            }
            return devices;
        });

        registerHandler('arduino:device', 'device', async (_event, request: { fqbn: string }) => {
            const device = await this.deviceServer.getDeviceByFQBN(request.fqbn);
            if (!device) {
                throw new Error(`Device with FQBN ${request.fqbn} not found`);
            }
            return device;
        });

        registerHandler('arduino:extensions', 'extensions-list', async () => this.extensionCatalog.listExtensions());
    }

    /**
     * Cleans up resources used by the IPC backend server, including stopping the Arduino service and removing IPC listeners.
     */
    async cleanup() {
        logger.info('Cleaning up IPC backend server...');

        // Cleanup Arduino service (stop daemon)
        if (this.arduinoService) {
            await this.arduinoService.cleanup();
        }

        // Remove IPC handlers
        this.channels.forEach(channel => {
            ipcMain.removeHandler(channel);
        });
        this.channels = [];

        logger.info('IPC backend server cleanup complete.');
    }
}
