import * as Blockly from 'blockly/core';
import { theme } from './theme';
import { loadFromLocalStorage, saveToLocalStorage } from './serialization';
import { BlockGuiOptions } from './types';
import { createRuntimes, Runtimes } from '@/features/link/frontend/';
import { Board, CodingLanguage, Port } from '@/features';
import { SerialOptions } from '@/contracts/types/ArduinoService';
import { ArduinoService } from '@/features/arduino-cli/frontend';
import { DeviceService } from '@/features/devices/frontend';
import { arduinoGenerator } from '@/features/extensions/generators/builtin/arduino';

/**
 * Singleton class that manages the Blockly workspace, extensions, and interactions with backend services.
 * This class provides a high-level API for the frontend to interact with the backend services and handle the Blockly workspace state.
 * The BlockGui is responsible for:
 * - Initializing the Blockly workspace.
 * - Managing the workspace state by providing save and load functionality.
 * - Managing code generation by regularly updating the generated code and providing functionality to change the coding language.
 * - Providing an API for the extension runtime.
 * - Providing an API for the device runtime.
 * - Providing an API for the Arduino runtime.
 *
 */
export class BlockGui {
    private static instance: BlockGui | undefined;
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
            saveToLocalStorage(this.workspace);
        });

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || this.workspace.isDragging()) return;
            this.updateCode();
        });
    }

    /** Restores saved workspace state after extensions have been registered and activated. */
    private initializeWorkspace() {
        loadFromLocalStorage(this.workspace);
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

    /** Activates an extension by id. */
    public async activateExtension(id: string) {
        const metadata = await this.runtimes.extension.getExtensionMetadata(id);
        if (metadata === undefined) throw Error(`Extension with id '${id}' not found.`);
        if (this.runtimes.extension.hasLibraries(id)) {
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            const libraries = this.runtimes.extension.getLibraries(id)!;
            for (const library of libraries) {
                await this.arduinoInstallLibrary(library.name, library.version);
            }
        }
        await this.runtimes.extension.activateExtension(id);
    }

    /** Deactivate and unregister an extension by id. */
    public async unloadExtension(id: string) {
        await this.deactivateExtension(id);
        await this.runtimes.extension.unloadExtension(id);
    }

    /** Deactivates an extension by id. */
    public async deactivateExtension(id: string) {
        await this.runtimes.extension.deactivateExtension(id);
    }

    /** Retrieves a device by its FQBN. */
    public async getDeviceByFqbn(fqbn: string) {
        return await this.runtimes.device.getDeviceByFqbn(fqbn);
    }

    /** Checks if the Arduino cli is ready. */
    public async arduinoIsReady() {
        return await this.runtimes.arduino.isReady();
    }

    /** Lists all connected Arduino boards. */
    public async arduinoListBoards() {
        return await this.runtimes.arduino.listBoards();
    }

    /** Lists all available libraries. */
    public async arduinoListLibraries() {
        return await this.runtimes.arduino.listLibraries();
    }

    /** Installs the specified library. */
    public async arduinoInstallLibrary(name: string, version?: string) {
        return await this.runtimes.arduino.installLibrary(name, version);
    }

    /** Uninstalls the specified library. */
    public async arduinoUninstallLibrary(name: string) {
        return await this.runtimes.arduino.uninstallLibrary(name);
    }

    /** Upgrades all installed libraries. */
    public async arduinoUpgradeLibraries() {
        if (await this.runtimes.arduino.areLibrariesUpgradable()) {
            return await this.runtimes.arduino.upgradeAllLibraries();
        }
    }

    /** Lists all available platforms/cores. */
    public async arduinoListPlatforms() {
        return await this.runtimes.arduino.listPlatforms();
    }

    /** Installs the specified platform/core. */
    public async arduinoInstallPlatform(name: string) {
        return await this.runtimes.arduino.installPlatform(name);
    }

    /** Uninstalls the specified platform/core. */
    public async arduinoUninstallPlatform(name: string) {
        return await this.runtimes.arduino.uninstallPlatform(name);
    }

    /** Upgrades all installed platforms/cores. */
    public async arduinoUpgradePlatforms() {
        if (await this.runtimes.arduino.arePlatformsUpgradable()) {
            return await this.runtimes.arduino.upgradeAllPlatforms();
        }
    }

    /** Lists all available devices. */
    public async listAvailableDevices() {
        const loadedDevices = await this.runtimes.device.listDevices();
        const installedDevices = await this.runtimes.arduino.listInstalledDevices();
        const availableDevices = installedDevices.map(board => loadedDevices.find(device => device.getFQBN() === board.fqbn)).filter(value => value !== undefined);

        return availableDevices;
    }

    /** Installs the platforms/cores for the specified device if it is not already installed. */
    public async installDevicePlatform(fqbn: string) {
        const platformNameParts = fqbn.split(':');
        platformNameParts.pop();
        const platformName = platformNameParts.join(':');
        if (!await this.arduinoListPlatforms().then(platforms => platforms.some(platform => platform.metadata?.id === platformName))) {
            await this.arduinoInstallPlatform(platformName);
        }
    }

    /** Compiles the given code for the specified Arduino board. */
    public async arduinoCompile(code: string, board: Board) {
        return await this.runtimes.arduino.compileCode(code, board);
    }

    /** Uploads the compiled code to the specified Arduino board. */
    public async arduinoUpload(buildPath: string, board: Board & Port) {
        return await this.runtimes.arduino.uploadCode(buildPath, board);
    }

    /** Opens the serial port for the specified Arduino board. */
    public async arduinoOpenSerial(onData: (data: string) => void, options?: SerialOptions) {
        return await this.runtimes.arduino.openSerial(onData, options);
    }

    /** Closes the serial port for the specified Arduino board. */
    public async arduinoCloseSerial() {
        return await this.runtimes.arduino.closeSerial();
    }

    /** Sends data over the serial port for the specified Arduino board. */
    public async arduinoSendSerial(data: string) {
        return await this.runtimes.arduino.sendSerial(data);
    }

    /** Updates the generated code based on the current workspace state. */
    private updateCode() {
        const code = this.runtimes.extension.generateCode(this.workspace); //TODO: Implement some way to get the blocks to warn the user about (for Arduino mostly those not attached to a loop, setup or function block)
        this.onCode(code);
    }

    /** Changes the coding language and updates the generated code. */
    public changeLanguage(language: CodingLanguage) {
        this.runtimes.extension.updateLanguage(language);
        this.updateCode();
    }

    /**
     * Initializes the BlockGui instance.
     * This method is the only way to create an instance of the BlockGui.
     * If the BlockGui has already been initialized, it returns the existing instance, therefore it cannot be used to update the instance.
     * It initializes the Blockly workspace, loads (built-in and first-party) and activates (built-in) extensions, and sets up the necessary runtimes for interacting with the backend services.
     * @param workspaceElement - The HTML element to inject the Blockly workspace into.
     * @param onCode - A callback function that is called whenever the generated code is updated. The generated code is passed as an argument to the callback.
     * @param options - Optional configuration {@link options|BlocklyOptions} for the BlockGui, including Blockly options, callbacks, and the initial coding language.
     * @returns A promise that resolves to the initialized BlockGui instance.
     */
    public static init(): Promise<BlockGui>;
    public static init(workspaceElement: HTMLElement, onCode: (code: string) => void, options?: BlockGuiOptions): Promise<BlockGui>;
    static async init(workspaceElement?: HTMLElement, onCode?: (code: string) => void, options?: BlockGuiOptions): Promise<BlockGui> {
        if (this.instance !== undefined && workspaceElement === undefined && onCode === undefined) {
            return this.instance;
        } else if (this.instance !== undefined && (workspaceElement !== undefined || onCode !== undefined)) {
            throw new Error(
                'BlockGui has already been initialized. The workspace element and onCode callback function can only be provided during the first initialization. To get the existing instance, call BlockGui.init() without any arguments.'
            );
        } else if (workspaceElement === undefined || onCode === undefined) {
            throw new Error('BlockGui has not been initialized yet. Please provide a workspace element and an onCode callback function to initialize the BlockGui.');
        } else {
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
                getVersion: runtimes.arduino.getVersion.bind(runtimes.arduino),
                isSerialOpen: runtimes.arduino.isSerialOpen.bind(runtimes.arduino),
                listBoards: runtimes.arduino.listBoards.bind(runtimes.arduino),
                listInstalledDevices: runtimes.arduino.listInstalledDevices.bind(runtimes.arduino),
                listPlatforms: runtimes.arduino.listPlatforms.bind(runtimes.arduino),
                listLibraries: runtimes.arduino.listLibraries.bind(runtimes.arduino)
            };
            const deviceService: DeviceService = {
                getDeviceByFQBN: runtimes.device.getDeviceByFqbn.bind(runtimes.device),
                listDevices: runtimes.device.listDevices.bind(runtimes.device),
                getCurrentDevice: runtimes.device.getCurrentDevice.bind(runtimes.device)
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
}
