import * as Blockly from 'blockly/core';
import { lightTheme, darkTheme } from './theme';
import { BlockGuiOptions, Callbacks, CodeListener } from './types';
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
    private static instance?: BlockGui;
    private options?: BlockGuiOptions;
    private workspace?: Blockly.WorkspaceSvg;
    private savedWorkspaceState?: Record<string, unknown>;
    /** List of registered code listeners */
    private codeListeners: CodeListener[] = [];
    private runtimes: Runtimes;

    private constructor(runtimes: Runtimes, options?: BlockGuiOptions) {
        this.runtimes = runtimes;
        this.options = options;

        if (options?.language !== undefined) this.runtimes.extension.updateLanguage(options.language);
    }

    /**
     * Attaches the Blockly workspace to the specified HTML element and sets up a prompt callback for user input.
     * It also sets up the change listener for the workspace to update the generated code whenever a change occurs.
     * Furthermore, it activates all built-in extensions that were already loaded.
     * @param workspaceElement - The {@link HTMLElement} to inject the {@link Blockly.Workspace} into.
     * @param promptCallback - A function providing a callback for the prompt dialog
     */
    public async attach(workspaceElement: HTMLElement, activeTheme: 'light' | 'dark', promptCallback?: Callbacks['promptCallback']) {
        if (promptCallback) {
            Blockly.dialog.setPrompt(promptCallback);
        }
        if (this.workspace) {
            this.detach();
        }
        this.workspace = Blockly.inject(workspaceElement, {
            toolbox: {
                kind: 'categoryToolbox',
                contents: []
            },
            renderer: 'zelos',
            theme: activeTheme === 'light' ? lightTheme : darkTheme,
            media: 'media/',
            sounds: true,
            ...this.options
        });

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || (this.workspace && this.workspace.isDragging())) return;
            this.updateCode();
        });
        await this.activateBuiltinExtensions();
        this.runtimes.extension.refreshToolbox(this.workspace);
        if (this.savedWorkspaceState) {
            this.loadWorkspaceState(this.savedWorkspaceState);
        }
    }

    /**
     * Detaches and disposes the current Blockly workspace, saving its state in memory so it can be restored.
     */
    public detach() {
        if (this.workspace) {
            try {
                this.savedWorkspaceState = this.getWorkspaceState();
            } catch {
                // Ignore if workspace state cannot be saved
            }
            this.workspace.dispose();
            this.workspace = undefined;
        }
    }

    /** Gets the workspace as a serialized JSON object. */
    public getWorkspaceState(): Record<string, unknown> {
        if (!this.workspace) {
            throw new Error('Workspace not initialized');
        }
        return Blockly.serialization.workspaces.save(this.workspace);
    }

    /** Loads the workspace from a serialized JSON object. */
    public loadWorkspaceState(state: Record<string, unknown>) {
        if (!this.workspace) {
            throw new Error('Workspace not initialized');
        }
        Blockly.Events.disable();
        try {
            this.workspace.clear();
            Blockly.serialization.workspaces.load(state, this.workspace, undefined);
        } finally {
            Blockly.Events.enable();
        }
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
        if (!this.workspace) {
            throw new Error('Workspace not initialized');
        }
        await this.runtimes.extension.activateExtension(id, this.workspace);
    }

    /** Deactivate and unregister an extension by id. */
    public async unloadExtension(id: string) {
        await this.deactivateExtension(id);
        await this.runtimes.extension.unloadExtension(id);
    }

    /** Deactivates an extension by id. */
    public async deactivateExtension(id: string) {
        if (!this.workspace) {
            throw new Error('Workspace not initialized');
        }
        await this.runtimes.extension.deactivateExtension(id, this.workspace);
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
        const connectedBoards = await this.runtimes.arduino.listBoards();
        const loadedDevices = await this.runtimes.device.listDevices();
        return connectedBoards.map(board => {
            const device = loadedDevices.find(device => device.getFQBN() === board.matching.find(m => m.fqbn === device?.getFQBN())?.fqbn);
            return {
                board: board,
                device: device
            };
        });
    }

    /** Lists all available devices. */
    public async listAvailableDevices() {
        const loadedDevices = await this.runtimes.device.listDevices();
        const installedDevices = await this.runtimes.arduino.listInstalledDevices();
        const availableDevices = installedDevices.map(board => loadedDevices.find(device => device.getFQBN() === board.fqbn)).filter(value => value !== undefined);

        return availableDevices;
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

    /** Registers a code listener that is called whenever the generated code is updated. Returns an unsubscribe function*/
    public onCodeChanged(listener: CodeListener) {
        if (!this.workspace) {
            throw new Error('Workspace not initialized');
        }
        this.codeListeners.push(listener);
        listener(this.runtimes.extension.generateCode(this.workspace));

        return () => {
            this.codeListeners = this.codeListeners.filter(l => l !== listener);
        };
    }

    /** Updates the generated code based on the current workspace state and sends update to all registered listeners */
    private updateCode() {
        if (!this.workspace) {
            throw new Error('Workspace not initialized');
        }
        const code = this.runtimes.extension.generateCode(this.workspace); //TODO: Implement some way to get the blocks to warn the user about (for Arduino mostly those not attached to a loop, setup or function block)
        this.codeListeners.forEach(listener => listener(code));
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
     * @param options - Optional configuration {@link options|BlocklyOptions} for the BlockGui, including Blockly options, callbacks, and the initial coding language.
     * @returns A promise that resolves to the initialized BlockGui instance.
     */
    public static init(): Promise<BlockGui>;
    public static async init(options?: BlockGuiOptions): Promise<BlockGui> {
        if (this.instance !== undefined) {
            return this.instance;
        } else {
            const runtimes = await createRuntimes();
            await runtimes.arduino.init({});
            await runtimes.device.init({});
            const arduinoService: ArduinoService = {
                getVersion: runtimes.arduino.getVersion.bind(runtimes.arduino),
                isSerialOpen: runtimes.arduino.isSerialOpen.bind(runtimes.arduino),
                listBoards: runtimes.arduino.listBoards.bind(runtimes.arduino),
                listInstalledDevices: runtimes.arduino.listInstalledDevices.bind(runtimes.arduino)
            };
            const deviceService: DeviceService = {
                getDeviceByFQBN: runtimes.device.getDeviceByFqbn.bind(runtimes.device),
                listDevices: runtimes.device.listDevices.bind(runtimes.device),
                getCurrentDevice: runtimes.device.getCurrentDevice.bind(runtimes.device)
            };
            await runtimes.extension.init({
                services: {
                    arduino: arduinoService,
                    device: deviceService
                },
                generators: {
                    arduino: arduinoGenerator
                }
            });
            this.instance = new BlockGui(runtimes, options);

            try {
                await this.instance.loadAvailableExtensions();
            } catch (e) {
                // eslint-disable-next-line no-console
                console.warn('Failed to load extensions from backend:', e); //TODO: Replace with frontend logger and then remove eslint disable comment
            }

            return this.instance;
        }
    }
}
