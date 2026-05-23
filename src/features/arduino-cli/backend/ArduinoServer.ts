import CliArduinoGrpcClient from './CliArduinoGrpcClient';
import { Board, Port } from '../types';
import { Server } from '@/features/link/backend/Server';
import { ArduinoApi } from '../api';
import { Handler } from '@/features/link/backend/handler';

export class ArduinoServer extends Server<typeof ArduinoApi> {
    private arduinoService: CliArduinoGrpcClient = new CliArduinoGrpcClient();

    constructor(handler: Handler) {
        super(ArduinoApi, handler);
        this.setupHandlers({
            init: async ({ serialPort, baudRate }) => await this.init(serialPort, baudRate),
            getVersion: async () => await this.version(),
            listBoards: async () => await this.listBoards(),
            compileCode: async ({ code, board }) => await this.compile(code, board),
            uploadCode: async ({ buildPath, board }) => await this.upload(buildPath, board),
            installPlatform: async ({ platform }) => await this.installPlatform(platform),
            listInstalledDevices: async () => await this.listInstalledBoards(),
            openSerial: async ({ baudRate, serialPort }) => await this.serialOpen(data => this.handleData('serial-data', data), { serialPort, baudRate }),
            closeSerial: async () => await this.serialClose(),
            sendSerial: async ({ data }) => await this.sendSerial(data),
            updateBaudRate: async ({ baudRate }) => await this.updateBaudRate(baudRate),
            serialStatus: async () => await this.isSerialOpen(),
            isReady: async () => await this.ready()
        });
    }

    private init = async (serialPort?: string, baudRate?: number) => await this.arduinoService.init({ serialPort, baudRate });

    private ready = async () => await this.arduinoService.isReady();

    private version = async () => await this.arduinoService.getVersion();

    private listBoards = async () => await this.arduinoService.listBoards();

    private compile = async (sourceCode: string, board: Board) => await this.arduinoService.compileCode(sourceCode, board);

    private upload = async (sketchPath: string, board: Board & Port) => await this.arduinoService.uploadCode(sketchPath, board);

    private installPlatform = async (platformId: string) => await this.arduinoService.installPlatform(platformId);

    private listInstalledBoards = async () => await this.arduinoService.listInstalledBoards();

    private serialOpen = async (onData: (data: string) => void, options?: { serialPort?: string; baudRate?: number }) => await this.arduinoService.openSerial(onData, options);

    private serialClose = async () => await this.arduinoService.closeSerial();

    private sendSerial = async (data: string) => await this.arduinoService.sendSerial(data);

    private updateBaudRate = async (baudRate: number) => await this.arduinoService.updateBaudRate(baudRate);

    private isSerialOpen = async () => await this.arduinoService.isSerialOpen();

    async stop(): Promise<void> {
        super.stop();
        await this.arduinoService.cleanup();
    }
}
