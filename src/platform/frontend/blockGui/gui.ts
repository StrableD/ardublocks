import * as Blockly from 'blockly/core';
import { theme } from './theme';
import { load, save } from './serialization';
import { BlockGuiOptions } from './types';
import { createRuntimes, Runtimes } from '@/features/link/frontend/';
import { Board, CodingLanguage, Port } from '@/features';
import { SerialOptions } from '@/contracts/types/ArduinoService';
import { ArduinoService } from '@/features/arduino-cli/frontend';
import { DeviceService } from '@/features/devices/frontend';
import { arduinoGenerator } from '@/features/extensions/generators/builtin/arduino';

export class BlockGui {
    private static instance: BlockGui | null = null;
    private workspace: Blockly.WorkspaceSvg;
    private onCode: (code: string) => void;
    private runtimes: Runtimes;

    private constructor(workspace: Blockly.WorkspaceSvg, onCode: (code: string) => void, runtimes: Runtimes, language?: CodingLanguage) {
        this.workspace = workspace;
        this.onCode = onCode;
        this.runtimes = runtimes;

        if (language !== undefined) this.runtimes.extension.updateLanguage(language);

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent) return;
            save(this.workspace);
        });

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || this.workspace.isDragging()) return;
            this.updateCode();
        });
    }

    /** Restores saved workspace state after extensions have been registered and activated. */
    private initializeWorkspace() {
        load(this.workspace);
        this.updateCode();
    }

    /** List available extensions from backend. */
    public async listAvailableExtensions() {
        return await this.runtimes.extension.listExtensionMetadata();
    }

    /** Loads builtin and first-party extensions from the backend catalog. */
    public async loadAvailableExtensions() {
        const catalog = await this.listAvailableExtensions();
        for (const entry of catalog) {
            if (entry.origin === 'third-party') {
                continue;
            }
            await this.loadExtension(entry.manifest.id, { activate: false });
        }
    }

    /** Activates all builtin extensions that were already loaded. */
    private async activateBuiltinExtensions() {
        const catalog = await this.listAvailableExtensions();
        for (const entry of catalog) {
            if (entry.origin !== 'builtin') {
                continue;
            }
            await this.activateExtension(entry.manifest.id);
        }
    }

    /** Load and register a frontend extension module by id (from backend catalog). */
    public async loadExtension(id: string, options?: { activate?: boolean }) {
        await this.runtimes.extension.loadExtension(id);
        if (options?.activate) {
            await this.activateExtension(id);
        }
    }

    public async activateExtension(id: string) {
        await this.runtimes.extension.activateExtension(id);
    }

    /** Deactivate and unregister an extension by id. */
    public async unloadExtension(id: string) {
        await this.deactivateExtension(id);
        await this.runtimes.extension.unloadExtension(id);
    }

    public async deactivateExtension(id: string) {
        await this.runtimes.extension.deactivateExtension(id);
    }

    public async getDeviceByFqbn(fqbn: string) {
        return await this.runtimes.device.getDeviceByFqbn(fqbn);
    }

    public async arduinoIsReady() {
        return await this.runtimes.arduino.isReady();
    }

    public async arduinoListBoards() {
        return await this.runtimes.arduino.listBoards();
    }

    public async listAvailableDevices() {
        const loadedDevices = await this.runtimes.device.listDevices();
        const installedDevices = await this.runtimes.arduino.listInstalledDevices();
        const availableDevices = installedDevices.map(board => loadedDevices.find(device => device.getFQBN() === board.fqbn)).filter(value => value !== undefined);

        return availableDevices;
    }

    public async arduinoCompile(code: string, board: Board) {
        return await this.runtimes.arduino.compileCode(code, board);
    }

    public async arduinoUpload(buildPath: string, board: Board & Port) {
        return await this.runtimes.arduino.uploadCode(buildPath, board);
    }

    public async arduinoOpenSerial(onData: (data: string) => void, options?: SerialOptions) {
        return await this.runtimes.arduino.openSerial(onData, options);
    }

    public async arduinoCloseSerial() {
        return await this.runtimes.arduino.closeSerial();
    }

    public async arduinoSendSerial(data: string) {
        return await this.runtimes.arduino.sendSerial(data);
    }

    private updateCode() {
        const code = this.runtimes.extension.generateCode(this.workspace); //TODO: Implement some way to get the blocks to warn the user about (for Arduino mostly those not attached to a loop, setup or function block)
        this.onCode(code);
    }

    public changeLanguage(language: CodingLanguage) {
        this.runtimes.extension.updateLanguage(language);
        this.updateCode();
    }

    public static async init(workspaceElement: HTMLElement, onCode: (code: string) => void, options?: BlockGuiOptions): Promise<BlockGui> {
        if (this.instance) {
            return this.instance;
        }
        if (options?.promptCallback) {
            Blockly.dialog.setPrompt(options.promptCallback);
        }

        const runtimes = await createRuntimes();

        const workspace = Blockly.inject(workspaceElement, {
            toolbox: {
                kind: 'categoryToolbox',
                contents: []
            },
            renderer: 'zelos',
            theme: theme,
            media: 'media/',
            sounds: true,
            ...options
        });
        await runtimes.arduino.init({});
        await runtimes.device.init({});
        const arduinoService: ArduinoService = {
            getVersion: runtimes.arduino.getVersion,
            isSerialOpen: runtimes.arduino.isSerialOpen,
            listBoards: runtimes.arduino.listBoards,
            listInstalledDevices: runtimes.arduino.listInstalledDevices
        };
        const deviceService: DeviceService = {
            getDeviceByFQBN: runtimes.device.getDeviceByFqbn,
            listDevices: runtimes.device.listDevices
        };
        await runtimes.extension.init({
            workspace: workspace,
            services: {
                arduino: arduinoService,
                device: deviceService
            },
            generators: {
                arduino: arduinoGenerator
            }
        });
        this.instance = new BlockGui(workspace, onCode, runtimes, options?.language);

        try {
            await this.instance.loadAvailableExtensions();
            await this.instance.activateBuiltinExtensions();
        } catch (e) {
            // eslint-disable-next-line no-console
            console.warn('Failed to load extensions from backend:', e); //TODO: Replace with frontend logger and then remove eslint disable comment
        } finally {
            this.instance.initializeWorkspace();
        }

        return this.instance;
    }
}
