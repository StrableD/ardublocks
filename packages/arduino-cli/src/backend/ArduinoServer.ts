import { type Handler, Server } from '@ardublocks/link/backend/api';
import { ArduinoApi } from '../api';
import type { Board, Port } from '../types';
import type ArduinoService from './ArduinoService';
import CliArduinoGrpcClient from './CliArduinoGrpcClient';

/**
 * ArduinoServer is responsible for handling API requests related to the Arduino CLI backend.
 * It extends the generic {@link Server} class to implement the specific API endpoints defined in {@link ArduinoApi} and delegates the actual work to the {@link CliArduinoGrpcClient} which communicates with the Arduino CLI daemon.
 */
export class ArduinoServer extends Server<typeof ArduinoApi> {
    /** The service for communication with the arduino cli */
    private arduinoService: ArduinoService = new CliArduinoGrpcClient();

    /**
     * Initializes the ArduinoServer with the given transport handler and sets up all route handlers.
     *
     * @param handler - Transport handler implementation to attach Arduino API routes to.
     */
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
            isReady: async () => await this.ready(),
            areLibrariesUpgradable: async () => await this.areLibrariesUpgradable(),
            upgradeAllLibraries: async () => await this.upgradeAllLibraries(),
            listLibraries: async () => await this.listLibraries(),
            installLibrary: async ({ libraryId, version }) => await this.installLibrary(libraryId, version),
            uninstallLibrary: async ({ libraryId }) => await this.uninstallLibrary(libraryId),
            listPlatforms: async () => await this.listPlatforms(),
            uninstallPlatform: async ({ platform }) => await this.uninstallPlatform(platform),
            arePlatformsUpgradable: async () => await this.arePlatformsUpgradable(),
            upgradeAllPlatforms: async () => await this.upgradeAllPlatforms()
        });
    }

    private init = async (serialPort?: string, baudRate?: number) => {
        throw new Error('Deprecated: Init is now handled by the Wails Go backend natively.');
    };

    private ready = async () => await this.arduinoService.isReady();

    private version = async () => {
        throw new Error('Deprecated: GetVersion is now handled by the Wails Go backend natively.');
    };

    private listBoards = async () => {
        throw new Error('Deprecated: ListBoards is now handled by the Wails Go backend natively.');
    };

    private compile = async (sourceCode: string, board: Board) => { throw new Error('Deprecated: compileCode is now handled by the Wails Go backend natively.'); }

    private upload = async (sketchPath: string, board: Board & Port) => { throw new Error('Deprecated: uploadCode is now handled by the Wails Go backend natively.'); }

    private installPlatform = async (platformId: string) => {
        throw new Error('Deprecated: InstallPlatform is now handled by the Wails Go backend natively.');
    };

    private listPlatforms = async () => {
        throw new Error('Deprecated: ListPlatforms is now handled by the Wails Go backend natively.');
    };

    private upgradeAllPlatforms = async () => {
        throw new Error('Deprecated: UpgradeAllPlatforms is now handled by the Wails Go backend natively.');
    };

    private arePlatformsUpgradable = async () => {
        throw new Error('Deprecated: ArePlatformsUpgradable is now handled by the Wails Go backend natively.');
    };

    private uninstallPlatform = async (platformId: string) => {
        throw new Error('Deprecated: UninstallPlatform is now handled by the Wails Go backend natively.');
    };

    private listInstalledBoards = async () => {
        throw new Error('Deprecated: ListInstalledDevices is now handled by the Wails Go backend natively.');
    };

    private listLibraries = async () => {
        throw new Error('Deprecated: ListLibraries is now handled by the Wails Go backend natively.');
    };

    private installLibrary = async (libraryId: string, version?: string) => {
        throw new Error('Deprecated: InstallLibrary is now handled by the Wails Go backend natively.');
    };

    private uninstallLibrary = async (libraryId: string) => {
        throw new Error('Deprecated: UninstallLibrary is now handled by the Wails Go backend natively.');
    };

    private areLibrariesUpgradable = async () => {
        throw new Error('Deprecated: AreLibrariesUpgradable is now handled by the Wails Go backend natively.');
    };

    private upgradeAllLibraries = async () => {
        throw new Error('Deprecated: UpgradeAllLibraries is now handled by the Wails Go backend natively.');
    };

    private serialOpen = async (onData: (data: string) => void, options?: { serialPort?: string; baudRate?: number }) => { throw new Error('Deprecated: openSerial is now handled by the Wails Go backend natively.'); }

    private serialClose = async () => { throw new Error('Deprecated: closeSerial is now handled by the Wails Go backend natively.'); }

    private sendSerial = async (data: string) => { throw new Error('Deprecated: sendSerial is now handled by the Wails Go backend natively.'); }

    private updateBaudRate = async (baudRate: number) => { throw new Error('Deprecated: updateBaudRate is now handled by the Wails Go backend natively.'); }

    private isSerialOpen = async () => { throw new Error('Deprecated: isSerialOpen is now handled by the Wails Go backend natively.'); }

    async stop(): Promise<void> {
        super.stop();
        await this.arduinoService.cleanup();
    }
}
