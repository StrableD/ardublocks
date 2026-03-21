import { ArduinoServiceClient } from './ArduinoServiceClient';
import type { Board, Port } from '.';
import { SerialOptions, BoardInfo } from '@/shared/types/ArduinoService';
import { ApiResponse, ElectronAPI } from '@/shared/types/electron';
import DeviceRegistry from '../devices/common/DeviceRegistry';
import { Device, DeviceData } from '@/shared/types/Devices';

/**
 * IPC client for Electron renderer process.
 * Communicates with the main process via IPC channels.
 */
export class IpcArduinoClient extends ArduinoServiceClient {
    private serialDataCallback: ((data: string) => void) | null = null;
    private ipc: ElectronAPI['ipcRenderer'];

    /**
     * Initializes the IPC client and sets up event listeners for serial data.
     * Throws an error if the Electron IPC API is not available, which likely means the code is not running in an Electron environment.
     */
    constructor() {
        super();
        if (!window.electron?.ipcRenderer) {
            throw new Error('Electron IPC not available. Are you running in Electron?');
        }
        this.ipc = window.electron.ipcRenderer;
        this.setupEventListeners();
        this.fetchDevices();
    }

    /**
     * Sets up IPC event listeners for receiving serial data from the main process.
     * When serial data is received, it calls the registered callback (if any) and emits a 'serial-data' event for any listeners.
     * This allows both direct callback handling and event-based handling of incoming serial data.
     * @internal
     */
    private setupEventListeners() {
        // Listen for serial data from main process
        this.ipc.on('arduino:serial-data', (data: string) => {
            if (this.serialDataCallback) {
                this.serialDataCallback(data);
            }
            this.emit('serial-data', data);
        });
    }

    private async fetchDevices() {
        try {
            const deviceFQBNs: ApiResponse<string[]> = await this.ipc.invoke('arduino:devices');
            if (!deviceFQBNs.success) {
                throw new Error(deviceFQBNs.error || 'Failed to fetch device FQBNs');
            }
            const rawDevices: ApiResponse<DeviceData>[] = await Promise.all(
                deviceFQBNs.data?.map(fqbn => this.ipc.invoke<{ fqbn: string }, DeviceData>('arduino:device', { fqbn })) || []
            );
            if (rawDevices.some(res => !res.success)) {
                console.warn(
                    'Some devices failed to fetch:',
                    rawDevices.filter(res => !res.success).map(res => res.error)
                );
            }
            const devices: Device[] = rawDevices
                .filter(res => res.success)
                .map(res => res.data)
                .filter((data): data is DeviceData => !!data)
                .map(Device.fromJson);
            DeviceRegistry.getInstance().loadDevices(devices);
        } catch (error) {
            console.error('Error fetching devices:', error);
        }
    }

    /**
     * {@inheritDoc ArduinoServiceClient.init}
     * @override
     */
    async init(options?: SerialOptions): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:init', {
            serialPort: options?.serialPort,
            baudRate: options?.baudRate
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to initialize Arduino service');
        }
    }

    /**
     * {@inheritDoc ArduinoServiceClient.isReady}
     * @override
     */
    async isReady(): Promise<boolean> {
        const response: ApiResponse<boolean> = await this.ipc.invoke('arduino:ready');

        if (!response.success) {
            throw new Error(response.error || 'Failed to check if Arduino service is ready');
        }

        return response.data ?? false;
    }

    /**
     * {@inheritDoc ArduinoServiceClient.getVersion}
     * @override
     */
    async getVersion(): Promise<string> {
        const response: ApiResponse<string> = await this.ipc.invoke('arduino:version');

        if (!response.success) {
            throw new Error(response.error || 'Failed to get Arduino CLI version');
        }

        return response.data ?? 'unknown';
    }

    /**
     * {@inheritDoc ArduinoServiceClient.listBoards}
     * @override
     */
    async listBoards(): Promise<BoardInfo[]> {
        const response: ApiResponse<BoardInfo[]> = await this.ipc.invoke('arduino:boards');

        if (!response.success) {
            throw new Error(response.error || 'Failed to list boards');
        }

        return response.data ?? [];
    }

    /**
     * {@inheritDoc ArduinoServiceClient.installPlatform}
     * @override
     */
    async installPlatform(platform_id: string): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:install-platform', { platform_id });

        if (!response.success) {
            throw new Error(response.error || 'Failed to install platform');
        }
    }

    /**
     * {@inheritDoc ArduinoServiceClient.listInstalledDevices}
     * @override
     */
    async listInstalledDevices(): Promise<Board[]> {
        const response: ApiResponse<Board[]> = await this.ipc.invoke('arduino:installed-devices');

        if (!response.success) {
            throw new Error(response.error || 'Failed to list installed devices');
        }

        return response.data ?? [];
    }

    /**
     * {@inheritDoc ArduinoServiceClient.compileCode}
     * @override
     */
    async compileCode(code: string, board: Board): Promise<string> {
        const response: ApiResponse<string> = await this.ipc.invoke('arduino:compile', {
            code,
            board
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to compile code');
        }

        return response.data ?? '';
    }

    /**
     * {@inheritDoc ArduinoServiceClient.uploadCode}
     * @override
     */
    async uploadCode(buildPath: string, board: Board & Port): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:upload', {
            buildPath,
            board
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to upload code');
        }
    }

    /**
     * {@inheritDoc ArduinoServiceClient.openSerial}
     * @override
     */
    async openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void> {
        this.serialDataCallback = onData;

        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:open', {
            serialPort: options?.serialPort,
            baudRate: options?.baudRate
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to open serial connection');
        }
    }

    /**
     * {@inheritDoc ArduinoServiceClient.closeSerial}
     * @override
     */
    async closeSerial(): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:close');

        if (!response.success) {
            throw new Error(response.error || 'Failed to close serial connection');
        }

        this.serialDataCallback = null;
    }

    /**
     * {@inheritDoc ArduinoServiceClient.sendSerial}
     * @override
     */
    async sendSerial(data: string): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:send', { data });

        if (!response.success) {
            throw new Error(response.error || 'Failed to send serial data');
        }
    }

    /**
     * {@inheritDoc ArduinoServiceClient.isSerialOpen}
     * @override
     */
    async isSerialOpen(): Promise<boolean> {
        const response: ApiResponse<boolean> = await this.ipc.invoke('arduino:serial:status');

        if (!response.success) {
            throw new Error(response.error || 'Failed to check serial status');
        }
        console.log('Checked serial status:', response);

        return response.data ?? false;
    }

    /**
     * {@inheritDoc ArduinoServiceClient.updateBaudRate}
     * @override
     */

    async updateBaudRate(baudRate: number): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:baudrate', { baudRate });

        if (!response.success) {
            throw new Error(response.error || 'Failed to update baud rate');
        }
    }

    /**
     * Cleans up IPC listeners to prevent memory leaks. Should be called when the client is no longer needed, such as when the component using it is unmounted.
     * This method removes the listener for 'arduino:serial-data' and clears the serial data callback reference.
     */
    cleanup() {
        this.ipc.removeAllListeners('arduino:serial-data');
        this.serialDataCallback = null;
    }
}
