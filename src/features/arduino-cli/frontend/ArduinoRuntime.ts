import { Transport } from '@/features/link/frontend';
import { Runtime, RuntimeOptions } from '@/features/link/frontend/Runtime';
import { ArduinoClient, ArduinoClientOptions } from './ArduinoClient';
import { Board, Port, SerialDataCallback } from '../types';
import { SerialOptions } from '../backend/types';

/** The options for the {@link ArduinoRuntime} constructor.*/
export interface ArduinoRuntimeOptions extends RuntimeOptions, ArduinoClientOptions {
    serialOptions?: SerialOptions;
}

/**
 * The `ArduinoRuntime` class serves as the main interface for the frontend to interact with the Arduino CLI functionalities.
 * It encapsulates the {@link  ArduinoClient} and provides methods to initialize the runtime, manage serial communication, compile and upload code, and interact with connected devices.
 */
export class ArduinoRuntime extends Runtime {
    protected client: ArduinoClient;
    private options?: ArduinoRuntimeOptions;

    constructor(transport: Transport, options?: ArduinoClientOptions) {
        super();
        this.client = new ArduinoClient(transport, options);
    }

    async init(options: SerialOptions): Promise<void> {
        if (this.options !== undefined) this.options.serialOptions = options;
        else this.options = { serialOptions: options };
        return await this.client.init(options);
    }

    async isReady() {
        return await this.client.isReady();
    }

    async listBoards() {
        return await this.client.listBoards();
    }

    async listInstalledDevices() {
        return await this.client.listInstalledDevices();
    }

    async compileCode(code: string, board: Board) {
        return await this.client.compileCode(code, board);
    }

    async uploadCode(buildPath: string, board: Board & Port) {
        return await this.client.uploadCode(buildPath, board);
    }

    onSerialDataRecieved(callback: SerialDataCallback) {
        this.client.onSerialDataRecieved(callback)
    }

    async openSerial(options?: SerialOptions) {
        if (this.options !== undefined) this.options.serialOptions = options;
        return await this.client.openSerial( options);
    }

    async closeSerial() {
        return await this.client.closeSerial();
    }

    async sendSerial(data: string) {
        return await this.client.sendSerial(data);
    }

    async isSerialSupported() {
        return await this.client.isSerialSupported();
    }

    async isSerialOpen() {
        return await this.client.isSerialOpen();
    }

    async updateBaudRate(baudRate: number) {
        return await this.client.updateBaudRate(baudRate);
    }

    async getVersion() {
        return await this.client.getVersion();
    }

    async installPlatform(platform: string) {
        return this.client.installPlatform(platform);
    }

    async listPlatforms() {
        return this.client.listPlatforms();
    }

    async upgradeAllPlatforms() {
        return this.client.upgradeAllPlatforms();
    }

    async arePlatformsUpgradable() {
        return this.client.arePlatformsUpgradable();
    }

    async uninstallPlatform(platform: string) {
        return this.client.uninstallPlatform(platform);
    }

    async listLibraries() {
        return this.client.listLibraries();
    }

    async installLibrary(libraryId: string, version?: string) {
        return this.client.installLibrary(libraryId, version);
    }

    async uninstallLibrary(libraryId: string) {
        return this.client.uninstallLibrary(libraryId);
    }

    async areLibrariesUpgradable() {
        return this.client.areLibrariesUpgradable();
    }

    async upgradeAllLibraries() {
        return this.client.upgradeAllLibraries();
    }
}
