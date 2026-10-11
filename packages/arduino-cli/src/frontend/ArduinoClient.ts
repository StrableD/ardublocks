import { Client, type Transport } from '@ardublocks/link/frontend/api';
import { ArduinoApi } from '../api';
import type { Board, Port, SerialOptions, SerialDataCallback } from '../types';
import type { WebClient } from './WebClient';
import * as ArduinoService from '../bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';

/** Represents the runtime environment for the Arduino client. */
export type ArduinoClientRuntime = 'web' | 'electron';

/**
 * The options for the {@link ArduinoClient} constructor, allowing configuration of the runtime environment.
 */
export interface ArduinoClientOptions {
    /** The runtime the client should use. */
    runtime?: ArduinoClientRuntime;
}

/**
 * The `ArduinoClient` class provides methods to interact with the Arduino CLI via the {@link ArduinoServer}.
 * It extends the generic {@link Client|`Client`} class, utilizing the defined {@link ArduinoApi} routes for communication with the backend service.
 * The behaviour might differ based on the runtime environment (web or electron), especially for serial communication, device detection and code upload.
 */
export class ArduinoClient extends Client<typeof ArduinoApi> {
    private readonly runtime: ArduinoClientRuntime;
    private webClient: WebClient | undefined;

    private serialDataCallbacks : (SerialDataCallback)[] = []

    constructor(transport?: Transport, options?: ArduinoClientOptions) {
        super(ArduinoApi, transport as Transport);
        const isDesktop = typeof window !== 'undefined' && ((window as any).wails !== undefined || (window as any).Electron !== undefined);
        this.runtime = options?.runtime ?? (isDesktop ? 'electron' : 'web');
    }

    async init(options?: SerialOptions) {
        if (this.runtime === 'electron') {
            await ArduinoService.Init();
            return;
        }

        const serialOptions =
            this.runtime === 'electron'
                ? {
                      baudRate: options?.baudRate,
                      serialPort: options?.serialPort
                  }
                : undefined;
        if (this.runtime === 'web') {
            const { WebClient } = await import('./WebClient');
            this.webClient = new WebClient(options?.baudRate ? { baudRate: options.baudRate } : undefined);
        }
        return this.call('init', serialOptions);
    }

    async isReady() {
        if (this.runtime === 'electron') {
            return true;
        }
        return await this.call('isReady');
    }

    async getVersion() {
        if (this.runtime === 'electron') {
            return await ArduinoService.GetVersion();
        }
        return await this.call('getVersion');
    }

    async listBoards() {
        if (this.runtime === 'electron') {
            return await ArduinoService.ListBoards() as any; // Cast for now, will map later if needed
        }
        return await this.call('listBoards');
    }

    async listInstalledDevices() {
        if (this.runtime === 'electron') {
            return await ArduinoService.ListInstalledDevices() as any;
        }
        return await this.call('listInstalledDevices');
    }

    async installPlatform(platform: string) {
        if (this.runtime === 'electron') {
            return await ArduinoService.InstallPlatform(platform);
        }
        return await this.call('installPlatform', { platform });
    }

    async listPlatforms() {
        if (this.runtime === 'electron') {
            return await ArduinoService.ListPlatforms() as any;
        }
        return await this.call('listPlatforms');
    }

    async upgradeAllPlatforms() {
        if (this.runtime === 'electron') {
            return await ArduinoService.UpgradeAllPlatforms();
        }
        return await this.call('upgradeAllPlatforms');
    }

    async arePlatformsUpgradable() {
        if (this.runtime === 'electron') {
            return await ArduinoService.ArePlatformsUpgradable();
        }
        return await this.call('arePlatformsUpgradable');
    }

    async uninstallPlatform(platform: string) {
        if (this.runtime === 'electron') {
            return await ArduinoService.UninstallPlatform(platform);
        }
        return await this.call('uninstallPlatform', { platform });
    }

    async listLibraries() {
        if (this.runtime === 'electron') {
            return await ArduinoService.ListLibraries() as any;
        }
        return await this.call('listLibraries');
    }

    async installLibrary(libraryId: string, version?: string) {
        if (this.runtime === 'electron') {
            return await ArduinoService.InstallLibrary(libraryId, version || '');
        }
        return await this.call('installLibrary', { libraryId, version });
    }

    async uninstallLibrary(libraryId: string) {
        if (this.runtime === 'electron') {
            return await ArduinoService.UninstallLibrary(libraryId);
        }
        return await this.call('uninstallLibrary', { libraryId });
    }

    async areLibrariesUpgradable() {
        if (this.runtime === 'electron') {
            return await ArduinoService.AreLibrariesUpgradable();
        }
        return await this.call('areLibrariesUpgradable');
    }

    async upgradeAllLibraries() {
        if (this.runtime === 'electron') {
            return await ArduinoService.UpgradeAllLibraries();
        }
        return await this.call('upgradeAllLibraries');
    }

    async compileCode(code: string, board: Board) {
        if (this.runtime === 'electron') {
            return await ArduinoService.CompileCode(code, board);
        }
        return await this.call('compileCode', { code, board });
    }

    async uploadCode(sketchPath: string, board: Board & Port) {
        if (this.runtime === 'web' && this.webClient !== undefined) {
            return await this.webClient.uploadCode(sketchPath, board);
        } else if (this.runtime === 'web') {
            throw new Error('WebClient is not initialized. Please call init() before uploading code.');
        } else if (this.runtime === 'electron') {
            return await ArduinoService.UploadCode(sketchPath, board, board.address || '');
        } else {
            return await this.call('uploadCode', { buildPath: sketchPath, board });
        }
    }

    onSerialDataRecieved(callback: SerialDataCallback){
        this.serialDataCallbacks.push(callback)
    }

    async openSerial(options?: SerialOptions) {
        if (this.runtime === 'web' && this.webClient !== undefined) {
            const serialPort = await this.webClient.listSerialPorts().then(ports => ports.find(port => port.getInfo().usbVendorId === options?.serialPort));
            if (serialPort === undefined) throw new Error('Serial port not found. Please make sure the device is connected and the correct serial port is specified.');
            return this.webClient.openSerialPort(serialPort, { baudRate: options?.baudRate ?? 9600 }, (data: string) => {
                this.serialDataCallbacks.forEach(cb => cb(data))
            });
        } else if (this.runtime === 'web') {
            throw new Error('WebClient is not initialized. Please call init() before opening serial port.');
        } else if (this.runtime === 'electron') {
            // @ts-ignore
            if (window.wails) {
                // @ts-ignore
                window.wails.Events.On('serial-data', (event: any) => {
                    this.serialDataCallbacks.forEach(cb => cb(event.data));
                });
            }
            return await ArduinoService.OpenSerial(options?.serialPort || '', options?.baudRate || 9600);
        }
        
        this.handleEmits('serialData', (data: string) => {
            this.serialDataCallbacks.forEach(cb => cb(data));
        });
        return this.call('openSerial', { baudRate: options?.baudRate, serialPort: options?.serialPort });
    }

    async closeSerial() {
        if (this.runtime === 'web' && this.webClient !== undefined) {
            await this.webClient.closeSerialPort();
        } else if (this.runtime === 'web') {
            throw new Error('WebClient is not initialized. Please call init() before closing serial port.');
        } else if (this.runtime === 'electron') {
            return await ArduinoService.CloseSerial();
        }
        return await this.call('closeSerial');
    }

    async sendSerial(data: string) {
        if (this.runtime === 'web' && this.webClient !== undefined) {
            return await this.webClient.sendSerialPortData(data);
        } else if (this.runtime === 'web') {
            throw new Error('WebClient is not initialized. Please call init() before sending serial data.');
        } else if (this.runtime === 'electron') {
            return await ArduinoService.SendSerial(data);
        }
        return await this.call('sendSerial', { data });
    }

    async isSerialSupported(): Promise<boolean> {
        if (this.runtime === 'electron') {
            return true;
        }
        return typeof navigator !== 'undefined' && 'serial' in navigator;
    }

    async isSerialOpen() {
        if (this.runtime === 'web' && this.webClient !== undefined) {
            return await this.webClient.isSerialPortOpen();
        } else if (this.runtime === 'web') {
            throw new Error('WebClient is not initialized. Please call init() before checking serial port status.');
        } else if (this.runtime === 'electron') {
            return await ArduinoService.IsSerialOpen();
        }
        return await this.call('isSerialOpen');
    }

    async updateBaudRate(baudRate: number) {
        if (this.runtime === 'web' && this.webClient !== undefined) {
            return await this.webClient.updateBaudRate(baudRate);
        } else if (this.runtime === 'web') {
            throw new Error('WebClient is not initialized. Please call init() before updating baud rate.');
        } else if (this.runtime === 'electron') {
            return await ArduinoService.UpdateBaudRate(baudRate);
        }
        return await this.call('updateBaudRate', { baudRate });
    }
}
