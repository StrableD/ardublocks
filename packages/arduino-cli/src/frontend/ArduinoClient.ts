import * as ArduinoService from '../bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';
import type { Board, BoardInfo, Library, Platform, Port, SerialDataCallback, SerialOptions } from '../types';
import type { WebClient } from './WebClient';

interface WindowWithWails {
    wails?: {
        Events?: {
            On?: (event: string, callback: (event: { data: string }) => void) => void;
        };
    };
    Electron?: unknown;
    chrome?: {
        webview?: unknown;
    };
}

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
 * The `ArduinoClient` class provides methods to interact with the Arduino CLI via Wails backend service.
 */
export class ArduinoClient {
    private readonly runtime: ArduinoClientRuntime;
    private webClient: WebClient | undefined;

    private serialDataCallbacks: SerialDataCallback[] = [];

    constructor(_transport?: unknown, options?: ArduinoClientOptions) {
        const win = typeof window !== 'undefined' ? (window as unknown as WindowWithWails) : undefined;
        const isDesktop = win !== undefined && (win.wails !== undefined || win.Electron !== undefined);
        this.runtime = options?.runtime ?? (isDesktop ? 'electron' : 'web');
    }

    async init(options?: SerialOptions) {
        if (typeof navigator !== 'undefined' && navigator.serial) {
            const { WebClient } = await import('./WebClient');
            this.webClient = new WebClient(options?.baudRate ? { baudRate: options.baudRate } : undefined);
        }
        await ArduinoService.Init();
    }

    async isReady() {
        return true;
    }

    async getVersion() {
        return await ArduinoService.GetVersion();
    }

    async listBoards(): Promise<BoardInfo[]> {
        return (await ArduinoService.ListBoards()) as unknown as BoardInfo[];
    }

    async listInstalledDevices(): Promise<Board[]> {
        return (await ArduinoService.ListInstalledDevices()) as unknown as Board[];
    }

    async installPlatform(platform: string) {
        return await ArduinoService.InstallPlatform(platform);
    }

    async listPlatforms(): Promise<Platform[]> {
        return (await ArduinoService.ListPlatforms()) as unknown as Platform[];
    }

    async upgradeAllPlatforms() {
        return await ArduinoService.UpgradeAllPlatforms();
    }

    async arePlatformsUpgradable() {
        return await ArduinoService.ArePlatformsUpgradable();
    }

    async uninstallPlatform(platform: string) {
        return await ArduinoService.UninstallPlatform(platform);
    }

    async listLibraries(): Promise<Library[]> {
        return (await ArduinoService.ListLibraries()) as unknown as Library[];
    }

    async installLibrary(libraryId: string, version?: string) {
        return await ArduinoService.InstallLibrary(libraryId, version || '');
    }

    async uninstallLibrary(libraryId: string) {
        return await ArduinoService.UninstallLibrary(libraryId);
    }

    async areLibrariesUpgradable() {
        return await ArduinoService.AreLibrariesUpgradable();
    }

    async upgradeAllLibraries() {
        return await ArduinoService.UpgradeAllLibraries();
    }

    async compileCode(code: string, board: Board) {
        return await ArduinoService.CompileCode(code, board);
    }

    async uploadCode(sketchPath: string, board: Board & Port) {
        if (this.webClient !== undefined) {
            return await this.webClient.uploadCode(sketchPath, board);
        }
        const portAddress = board.address || board.port || '';
        return await ArduinoService.UploadCode(sketchPath, board, portAddress);
    }

    onSerialDataRecieved(callback: SerialDataCallback) {
        this.serialDataCallbacks.push(callback);
    }

    async openSerial(options?: SerialOptions) {
        if (this.webClient !== undefined) {
            const serialPort = await this.webClient.listSerialPorts().then(ports => ports.find(port => port.getInfo().usbVendorId === options?.serialPort));
            if (serialPort === undefined) {
                throw new Error('Serial port not found. Please make sure the device is connected and the correct serial port is specified.');
            }
            return this.webClient.openSerialPort(serialPort, { baudRate: options?.baudRate ?? 9600 }, (data: string) => {
                this.serialDataCallbacks.forEach(cb => {
                    cb(data);
                });
            });
        }
        const win = typeof window !== 'undefined' ? (window as unknown as WindowWithWails) : undefined;
        if (win?.wails?.Events?.On) {
            win.wails.Events.On('serial-data', (event: { data: string }) => {
                this.serialDataCallbacks.forEach(cb => {
                    cb(event.data);
                });
            });
        }
        return await ArduinoService.OpenSerial(options?.serialPort || '', options?.baudRate || 9600);
    }

    async closeSerial() {
        if (this.webClient !== undefined) {
            await this.webClient.closeSerialPort();
            return;
        }
        return await ArduinoService.CloseSerial();
    }

    async sendSerial(data: string) {
        if (this.webClient !== undefined) {
            return await this.webClient.sendSerialPortData(data);
        }
        return await ArduinoService.SendSerial(data);
    }

    async isSerialSupported(): Promise<boolean> {
        const win = typeof window !== 'undefined' ? (window as unknown as WindowWithWails) : undefined;
        const isDesktop = win !== undefined && (win.wails !== undefined || win.chrome?.webview !== undefined);
        if (isDesktop) {
            return true;
        }
        return typeof navigator !== 'undefined' && Boolean(navigator.serial) && Boolean(navigator.usb);
    }

    async isSerialOpen() {
        if (this.webClient !== undefined) {
            return await this.webClient.isSerialPortOpen();
        }
        return await ArduinoService.IsSerialOpen();
    }

    async updateBaudRate(baudRate: number) {
        if (this.webClient !== undefined) {
            return await this.webClient.updateBaudRate(baudRate);
        }
        return await ArduinoService.UpdateBaudRate(baudRate);
    }
}
