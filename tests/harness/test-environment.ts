import { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import { DeviceRuntime } from '@ardublocks/devices/frontend';
import { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import { arduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import type { ExtensionRegister } from '@ardublocks/extensions/src/frontend/register';
import { BlockGui } from '../../packages/ui/src/lib/controller/BlockGui';
import { MockWailsIPCBridge } from './ipc-bridge';
import { VirtualArduinoCLI } from './virtual-arduino-cli';
import { VirtualDeviceCatalog } from './virtual-device-catalog';
import { VirtualExtensionServer } from './virtual-extension-server';
import { VirtualWorkspace } from './virtual-workspace';

export interface LogEntry {
    level: string;
    message: string;
    meta?: Record<string, unknown>;
}

export interface TestEnvironment {
    bridge: MockWailsIPCBridge;
    arduinoCLI: VirtualArduinoCLI;
    deviceCatalog: VirtualDeviceCatalog;
    extensionServer: VirtualExtensionServer;
    workspace: VirtualWorkspace;
    logs: LogEntry[];
    createBlockGui: () => Promise<BlockGui>;
    createArduinoRuntime: () => Promise<ArduinoRuntime>;
    createDeviceRuntime: () => Promise<DeviceRuntime>;
    createExtensionRuntime: () => Promise<ExtensionRuntime>;
    reset: () => void;
}

let activeEnvironment: TestEnvironment | null = null;

/**
 * Creates and configures a clean, fully simulated Ardublocks E2E test environment.
 */
export function createTestEnvironment(): TestEnvironment {
    const bridge = new MockWailsIPCBridge();
    const arduinoCLI = new VirtualArduinoCLI(bridge);
    const deviceCatalog = new VirtualDeviceCatalog(bridge);
    const extensionServer = new VirtualExtensionServer(bridge);
    const workspace = new VirtualWorkspace();
    const logs: LogEntry[] = [];

    // Register LoggingService handlers:
    bridge.registerMethod(86171170, (entry: unknown) => {
        logs.push(entry as LogEntry);
    });
    bridge.registerMethod(3257812417, () => {});

    const attachVirtualExtensionLoader = (runtime: ExtensionRuntime) => {
        runtime.loadExtension = async (id: string) => {
            const register = (runtime as unknown as { register?: ExtensionRegister }).register;
            if (!register) {
                throw new Error('ExtensionRuntime not properly initialized yet!');
            }

            let metadata = register.getExtensionMetadata(id);
            if (!metadata) {
                const catalog = await extensionServer.list();
                const entry = catalog.find(e => e.manifest.id === id);
                if (entry) {
                    register.registerExtensionMetadata(entry);
                    metadata = register.getExtensionMetadata(id);
                }
            }
            if (!metadata) {
                throw new Error(`Extension with id '${id}' not found.`);
            }

            const extensionModule = extensionServer.getExtensionModule(id);
            if (!extensionModule) {
                throw new Error(`Failed to load dynamic extension bundle for '${id}': 404 Not Found`);
            }

            register.registerExtension({
                ...extensionModule,
                ...metadata
            });
        };
    };

    const env: TestEnvironment = {
        bridge,
        arduinoCLI,
        deviceCatalog,
        extensionServer,
        workspace,
        logs,

        createArduinoRuntime: async () => {
            const runtime = new ArduinoRuntime();
            await runtime.init({});
            return runtime;
        },

        createDeviceRuntime: async () => {
            const runtime = new DeviceRuntime();
            await runtime.init({});
            return runtime;
        },

        createExtensionRuntime: async () => {
            const runtime = new ExtensionRuntime();
            const arduino = new ArduinoRuntime();
            const device = new DeviceRuntime();
            await arduino.init({});
            await device.init({});

            await runtime.init({
                services: {
                    arduino: {
                        getVersion: arduino.getVersion.bind(arduino),
                        isSerialOpen: arduino.isSerialOpen.bind(arduino),
                        listBoards: arduino.listBoards.bind(arduino),
                        listInstalledDevices: arduino.listInstalledDevices.bind(arduino),
                        listLibraries: arduino.listLibraries.bind(arduino),
                        listPlatforms: arduino.listPlatforms.bind(arduino)
                    },
                    device: {
                        getDeviceByFQBN: device.getDeviceByFqbn.bind(device),
                        listDevices: device.listDevices.bind(device),
                        getCurrentDevice: device.getCurrentDevice.bind(device)
                    }
                },
                generators: {
                    arduino: arduinoGenerator
                }
            });

            attachVirtualExtensionLoader(runtime);
            return runtime;
        },

        createBlockGui: async () => {
            (BlockGui as unknown as { instance?: BlockGui }).instance = undefined;
            const gui = await BlockGui.init();
            const runtime = (gui as unknown as { extensionRuntime?: ExtensionRuntime }).extensionRuntime;
            if (runtime) {
                attachVirtualExtensionLoader(runtime);
            }
            return gui;
        },

        reset: () => {
            bridge.reset();
            arduinoCLI.reset();
            deviceCatalog.reset();
            extensionServer.reset();
            workspace.clear();
            logs.length = 0;
            (BlockGui as unknown as { instance?: BlockGui }).instance = undefined;
        }
    };

    activeEnvironment = env;
    return env;
}

/**
 * Retrieves the currently active test environment.
 */
export function getTestEnvironment(): TestEnvironment {
    if (!activeEnvironment) {
        return createTestEnvironment();
    }
    return activeEnvironment;
}
