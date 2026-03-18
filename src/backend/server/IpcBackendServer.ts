import { ipcMain, IpcMainInvokeEvent } from 'electron';
import CliArduinoGrpcClient from '@/backend/link/CliArduinoGrpcClient';
import type {
    InitRequest,
    CompileRequest,
    UploadRequest,
    OpenSerialRequest,
    SendSerialRequest,
    UpdateBaudRateRequest,
} from './types';
import type { ApiResponse } from '@/shared/types/electron';
import { DeviceServer } from './DeviceServer';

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
    }

    /**
     * Sets up IPC handlers for various Arduino service operations such as initialization, compilation, uploading, and serial communication.
     */
    private setupIpcHandlers() {
        // Initialize Arduino service
        ipcMain.handle('arduino:init', async (_event: IpcMainInvokeEvent, request: InitRequest) => {
            try {
                await this.arduinoService.init({
                    serialPort: request.serialPort || '',
                    baudRate: request.baudRate || 9600,
                });
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Check if service is ready
        ipcMain.handle('arduino:ready', async () => {
            try {
                const ready = this.arduinoService.isReady();
                const response: ApiResponse<boolean> = { success: true, data: ready };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Get Arduino CLI version
        ipcMain.handle('arduino:version', async () => {
            try {
                const version = await this.arduinoService.getVersion();
                const response: ApiResponse<string> = { success: true, data: version };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // List connected boards
        ipcMain.handle('arduino:boards', async () => {
            try {
                const boards = await this.arduinoService.listBoards();
                const response: ApiResponse = { success: true, data: boards };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Install platform
        ipcMain.handle('arduino:install-platform', async (_event: IpcMainInvokeEvent, request: { platform_id: string }) => {
            try {
                await this.arduinoService.installPlatform(request.platform_id);
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // List installed devices
        ipcMain.handle('arduino:installed-devices', async () => {
            try {
                const devices = await this.arduinoService.listInstalledBoards();
                const response: ApiResponse = { success: true, data: devices };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Compile code
        ipcMain.handle('arduino:compile', async (_event: IpcMainInvokeEvent, request: CompileRequest) => {
            try {
                const buildPath = await this.arduinoService.compileCode(request.code, request.board);
                const response: ApiResponse<string> = { success: true, data: buildPath };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Upload code
        ipcMain.handle('arduino:upload', async (_event: IpcMainInvokeEvent, request: UploadRequest) => {
            try {
                await this.arduinoService.uploadCode(request.buildPath, request.board);
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Open serial connection
        ipcMain.handle('arduino:serial:open', async (_event: IpcMainInvokeEvent, request: OpenSerialRequest) => {
            try {
                await this.arduinoService.openSerial(
                    (data) => {
                        // Data is forwarded via event handlers
                        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                            this.mainWindow.webContents.send('arduino:serial-data', data);
                        }
                    },
                    request.serialPort && request.baudRate
                        ? { serialPort: request.serialPort, baudRate: request.baudRate }
                        : undefined
                );
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Close serial connection
        ipcMain.handle('arduino:serial:close', async () => {
            try {
                await this.arduinoService.closeSerial();
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Send serial data
        ipcMain.handle('arduino:serial:send', async (_event: IpcMainInvokeEvent, request: SendSerialRequest) => {
            try {
                await this.arduinoService.sendSerial(request.data);
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Check if serial is open
        ipcMain.handle('arduino:serial:status', async () => {
            try {
                const isOpen = this.arduinoService.isSerialOpen();
                const response: ApiResponse<boolean> = { success: true, data: isOpen };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Update baud rate
        ipcMain.handle('arduino:serial:baudrate', async (_event: IpcMainInvokeEvent, request: UpdateBaudRateRequest) => {
            try {
                await this.arduinoService.updateBaudRate(request.baudRate);
                const response: ApiResponse = { success: true };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // List loaded devices
        ipcMain.handle('arduino:devices', async () => {
            try {
                const devices = await this.deviceServer.getLoadedDevices();
                if (!devices || devices.length === 0) {
                    const response: ApiResponse = { success: false, error: 'No devices loaded' };
                    return response;
                }
                const response: ApiResponse = { success: true, data: devices };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
        });

        // Get device by FQBN
        ipcMain.handle('arduino:device', async (_event: IpcMainInvokeEvent, request: { fqbn: string }) => {
            try {
                const device = await this.deviceServer.getDeviceByFQBN(request.fqbn);
                if (!device) {
                    const response: ApiResponse = { success: false, error: `Device with FQBN ${request.fqbn} not found` };
                    return response;
                }
                const response: ApiResponse = { success: true, data: device };
                return response;
            } catch (error) {
                const response: ApiResponse = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                };
                return response;
            }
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
