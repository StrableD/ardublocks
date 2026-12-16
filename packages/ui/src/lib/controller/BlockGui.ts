/**
 * @fileoverview Main facade and singleton entry point for the ArduBlocks GUI controller architecture, orchestrating workspace, extension, device, Arduino, and code generation subsystems.
 */

import type { ArduinoService } from '@ardublocks/arduino-cli/frontend';
import type { DeviceService } from '@ardublocks/devices/frontend';
import { arduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import * as Blockly from 'blockly';
import { ArduinoController } from './ArduinoController';
import { CodeController } from './CodeController';
import { DeviceController } from './DeviceController';
import { EventBus } from './EventBus';
import { ExtensionController } from './ExtensionController';
import { createDefaultRuntimeRegistry, type Runtimes } from './RuntimeRegistry';
import type { BlockGuiOptions } from './types';
import { WorkspaceController } from './WorkspaceController';

/**
 * Main application facade that initializes and holds references to all sub-controllers.
 * Follows the Singleton pattern to ensure only one instance coordinates the UI state.
 */
export class BlockGui {
    private static instance?: BlockGui;

    /** Manages the Blockly workspace state and lifecycle. */
    readonly workspace: WorkspaceController;
    /** Manages custom block extensions and their integration. */
    readonly extensions: ExtensionController;
    /** Manages hardware device selection and properties. */
    readonly device: DeviceController;
    /** Manages interactions with the Arduino CLI backend. */
    readonly arduino: ArduinoController;
    /** Manages code generation based on the current workspace. */
    readonly code: CodeController;

    /**
     * Private constructor to enforce singleton pattern via init().
     * @param runtimes - Backend runtime connections.
     * @param options - Configuration options for the GUI.
     */
    private constructor(runtimes: Runtimes, options?: BlockGuiOptions) {
        const eventBus = new EventBus();
        this.workspace = new WorkspaceController(eventBus, options);

        this.extensions = new ExtensionController(runtimes.extension, runtimes.arduino, this.workspace, eventBus);

        this.device = new DeviceController(runtimes.device, runtimes.arduino, eventBus);

        this.arduino = new ArduinoController(runtimes.arduino, eventBus);

        this.code = new CodeController(runtimes.extension, this.workspace, eventBus);

        eventBus.emit('initCompleted', undefined);
    }

    public static init(): Promise<BlockGui>;
    /**
     * Initializes the BlockGui application, its runtimes, and all controllers.
     *
     * @param options - Configuration options for the GUI.
     * @returns A promise resolving to the singleton BlockGui instance.
     */
    public static async init(options?: BlockGuiOptions): Promise<BlockGui> {
        if (!BlockGui.instance) {
            const registry = createDefaultRuntimeRegistry();
            const runtimes = await registry.initAll();
            await runtimes.arduino.init({});
            await runtimes.device.init({});
            const arduinoService: ArduinoService = {
                getVersion: runtimes.arduino.getVersion.bind(runtimes.arduino),
                isSerialOpen: runtimes.arduino.isSerialOpen.bind(runtimes.arduino),
                listBoards: runtimes.arduino.listBoards.bind(runtimes.arduino),
                listInstalledDevices: runtimes.arduino.listInstalledDevices.bind(runtimes.arduino),
                listLibraries: runtimes.arduino.listLibraries.bind(runtimes.arduino),
                listPlatforms: runtimes.arduino.listPlatforms.bind(runtimes.arduino)
            };
            const deviceService: DeviceService = {
                getDeviceByFQBN: runtimes.device.getDeviceByFqbn.bind(runtimes.device),
                listDevices: runtimes.device.listDevices.bind(runtimes.device),
                getCurrentDevice: runtimes.device.getCurrentDevice.bind(runtimes.device),
                setCurrentDevice: runtimes.device.setCurrentDevice.bind(runtimes.device)
            };
            await runtimes.extension.init({
                services: {
                    arduino: arduinoService,
                    device: deviceService
                },
                generators: {
                    arduino: arduinoGenerator
                },
                blockly: Blockly
            });
            BlockGui.instance = new BlockGui(runtimes, options);
        }
        return BlockGui.instance;
    }

    static getInstance(): BlockGui | undefined {
        return BlockGui.instance;
    }

    /**
     * Synchronizes core Blockly and extension block translations with the given locale.
     *
     * @param locale - Target locale tag (e.g. 'en', 'de').
     */
    setLocale(locale: string) {
        this.extensions.setLocale(locale);
        this.workspace.setLocale(locale);
    }
}
