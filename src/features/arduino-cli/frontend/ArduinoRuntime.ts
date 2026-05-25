import { Transport } from '@/features/link/frontend';
import { Runtime, RuntimeOptions } from '@/features/link/frontend/Runtime';
import { ArduinoClient, ArduinoClientOptions } from './ArduinoClient';
import { Board, Port } from '../types';
import { SerialOptions } from '../backend/types';

export interface ArduinoRuntimeOptions extends RuntimeOptions {
    serialOptions?: SerialOptions;
}

export class ArduinoRuntime extends Runtime {
    protected client: ArduinoClient;
    private options?: ArduinoRuntimeOptions;

    constructor(transport: Transport, options?: ArduinoClientOptions) {
        super();
        this.client = new ArduinoClient(transport, options);
    }

    async init(options: ArduinoRuntimeOptions): Promise<void> {
        this.options = options;
        return await this.client.init(options.serialOptions);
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

    async openSerial(onData: (data: string) => void, options?: SerialOptions) {
        if (this.options !== undefined) this.options.serialOptions = options;
        return await this.client.openSerial(onData, options);
    }

    async closeSerial() {
        return await this.client.closeSerial();
    }

    async sendSerial(data: string) {
        return await this.client.sendSerial(data);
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
}
