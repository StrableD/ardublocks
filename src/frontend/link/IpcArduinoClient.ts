import { ArduinoServiceClient } from './ArduinoServiceClient';
import type { Board, Port } from '.';
import { SerialOptions, BoardInfo } from '@/shared/types/ArduinoService';
import { ApiResponse, ElectronAPI } from '@/shared/types/electron';

/**
 * IPC client for Electron renderer process.
 * Communicates with the main process via IPC channels.
 */
export class IpcArduinoClient extends ArduinoServiceClient {
    private serialDataCallback: ((data: string) => void) | null = null;
    private ipc: ElectronAPI['ipcRenderer'];
    
    constructor() {
        super();
        if (!window.electron?.ipcRenderer) {
            throw new Error('Electron IPC not available. Are you running in Electron?');
        }
        this.ipc = window.electron.ipcRenderer;
        this.setupEventListeners();
    }
    
    private setupEventListeners() {
        // Listen for serial data from main process
        this.ipc.on('arduino:serial-data', (data: string) => {
            if (this.serialDataCallback) {
                this.serialDataCallback(data);
            }
            this.emit('serial-data', data);
        });
    }
    
    async init(options?: SerialOptions): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:init', {
            serialPort: options?.serialPort,
            baudRate: options?.baudRate,
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to initialize Arduino service');
        }
    }
    
    async isReady(): Promise<boolean> {
        const response: ApiResponse<boolean> = await this.ipc.invoke('arduino:ready');
        
        if (!response.success) {
            throw new Error(response.error || 'Failed to check if Arduino service is ready');
        }
        
        return response.data ?? false;
    }
    
    async getVersion(): Promise<string> {
        const response: ApiResponse<string> = await this.ipc.invoke('arduino:version');
        
        if (!response.success) {
            throw new Error(response.error || 'Failed to get Arduino CLI version');
        }
        
        return response.data ?? 'unknown';
    }
    
    async listBoards(): Promise<BoardInfo[]> {
        const response: ApiResponse<BoardInfo[]> = await this.ipc.invoke('arduino:boards');
        
        if (!response.success) {
            throw new Error(response.error || 'Failed to list boards');
        }
        
        return response.data ?? [];
    }

    async installPlatform(platform_id: string): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:install-platform', { platform_id });

        if (!response.success) {
            throw new Error(response.error || 'Failed to install platform');
        }
    }

    async listInstalledDevices(): Promise<Board[]> {
        const response: ApiResponse<Board[]> = await this.ipc.invoke('arduino:installed-devices');

        if (!response.success) {
            throw new Error(response.error || 'Failed to list installed devices');
        }
        
        return response.data ?? [];
    }
    
    async compileCode(code: string, board: Board): Promise<string> {
        const response: ApiResponse<string> = await this.ipc.invoke('arduino:compile', {
            code,
            board,
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to compile code');
        }

        return response.data ?? '';
    }

    async uploadCode(buildPath: string, board: Board & Port): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:upload', {
            buildPath,
            board,
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to upload code');
        }
    }

    async openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void> {
        this.serialDataCallback = onData;

        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:open', {
            serialPort: options?.serialPort,
            baudRate: options?.baudRate,
        });

        if (!response.success) {
            throw new Error(response.error || 'Failed to open serial connection');
        }
    }

    async closeSerial(): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:close');

        if (!response.success) {
            throw new Error(response.error || 'Failed to close serial connection');
        }

        this.serialDataCallback = null;
    }

    async sendSerial(data: string): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:send', { data });

        if (!response.success) {
            throw new Error(response.error || 'Failed to send serial data');
        }
    }

    async isSerialOpen(): Promise<boolean> {
        const response: ApiResponse<boolean> = await this.ipc.invoke('arduino:serial:status');

        if (!response.success) {
            throw new Error(response.error || 'Failed to check serial status');
        }

        return response.data ?? false;
    }

    async updateBaudRate(baudRate: number): Promise<void> {
        const response: ApiResponse<void> = await this.ipc.invoke('arduino:serial:baudrate', { baudRate });

        if (!response.success) {
            throw new Error(response.error || 'Failed to update baud rate');
        }
    }

    cleanup() {
        this.ipc.removeAllListeners('arduino:serial-data');
        this.serialDataCallback = null;
    }
}
