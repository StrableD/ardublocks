import CliArduinoGrpcClient from './CliArduinoGrpcClient';
import { BoardInfo } from '@/contracts/types/ArduinoService';
import { Board } from './ArduinoService';

export class ArduinoServer {
    private static instance: ArduinoServer;
    private arduinoService: CliArduinoGrpcClient = new CliArduinoGrpcClient();

    private constructor() {}

    public static getInstance() {
        if (!this.instance) {
            this.instance = new ArduinoServer();
        }
        return this.instance;
    }

    async init(serialPort?: string , baudRate?: number): Promise<void> {
        this.arduinoService.init({ serialPort, baudRate });
    }

    async ready(): Promise<boolean> {
        return await this.arduinoService.isReady();
    }

    async version(): Promise<string> {
        return await this.arduinoService.getVersion();
    }

    async listBoards(): Promise<BoardInfo[]> {
        return await this.arduinoService.listBoards();
    }

    async compile(sourceCode: string, board: Board): Promise<void> {
        await this.arduinoService.compileCode(sourceCode, board);
    }

    async upload(sketchPath: string, board: Board): Promise<void> {
        await this.arduinoService.uploadCode(sketchPath, board);
    }

    async installPlatform(platformId: string): Promise<void> {
        await this.arduinoService.installPlatform(platformId);
    }

    async listInstalledBoards(): Promise<Board[]> {
        return await this.arduinoService.listInstalledBoards();
    }

    async serialOpen(onData: (data: string) => void, options?: { serialPort: string; baudRate: number }): Promise<void> {
        await this.arduinoService.openSerial(onData, options);
    }

    async serialClose(): Promise<void> {
        await this.arduinoService.closeSerial();
    }

    async sendSerial(data: string): Promise<void> {
        await this.arduinoService.sendSerial(data);
    }

    async updateBaudRate(baudRate: number): Promise<void> {
        await this.arduinoService.updateBaudRate(baudRate);
    }

    isSerialOpen(): boolean {
        return this.arduinoService.isSerialOpen();
    }

    async cleanup(): Promise<void> {
        await this.arduinoService.cleanup();
    }

    on(event: string, listener: (...args: any[]) => void) {
        this.arduinoService.on(event, listener);
    }
}
