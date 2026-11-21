import { describe, expect, it, vi } from 'vitest';
import { BlockGui } from './BlockGui';

vi.mock('@ardublocks/arduino-cli/frontend', () => {
    class MockArduinoRuntime {
        init = vi.fn().mockResolvedValue(undefined);
        getVersion = vi.fn().mockResolvedValue('1.5.0');
        isSerialOpen = vi.fn().mockResolvedValue(false);
        listBoards = vi.fn().mockResolvedValue([]);
        listInstalledDevices = vi.fn().mockResolvedValue([]);
        listLibraries = vi.fn().mockResolvedValue([]);
        listPlatforms = vi.fn().mockResolvedValue([]);
        onSerialDataRecieved = vi.fn();
        installPlatform = vi.fn().mockResolvedValue(undefined);
    }
    return { ArduinoRuntime: MockArduinoRuntime };
});

vi.mock('@ardublocks/devices/frontend', () => {
    class MockDeviceRuntime {
        init = vi.fn().mockResolvedValue(undefined);
        listDevices = vi.fn().mockResolvedValue([]);
        getDeviceByFqbn = vi.fn().mockResolvedValue(undefined);
        getCurrentDevice = vi.fn().mockReturnValue(undefined);
        setCurrentDevice = vi.fn();
    }
    return { DeviceRuntime: MockDeviceRuntime };
});

vi.mock('@ardublocks/extensions/frontend', () => {
    class MockExtensionRuntime {
        init = vi.fn().mockResolvedValue(undefined);
        listExtensionMetadata = vi.fn().mockResolvedValue([]);
        generateCode = vi.fn().mockReturnValue('');
        refreshToolbox = vi.fn();
    }
    return { ExtensionRuntime: MockExtensionRuntime };
});

describe('BlockGui Coordinator Unit Tests', () => {
    it('initializes and provides access to all sub-controllers as a singleton', async () => {
        const gui = await BlockGui.init();

        expect(gui).toBeDefined();
        expect(gui.workspace).toBeDefined();
        expect(gui.extensions).toBeDefined();
        expect(gui.device).toBeDefined();
        expect(gui.arduino).toBeDefined();
        expect(gui.code).toBeDefined();

        // Second init returns the exact same instance
        const gui2 = await BlockGui.init();
        expect(gui2).toBe(gui);
    });

    it('synchronizes extensions before workspace when setLocale is called', async () => {
        const gui = await BlockGui.init();
        const callOrder: string[] = [];
        vi.spyOn(gui.extensions, 'setLocale').mockImplementation(() => {
            callOrder.push('extensions');
        });
        vi.spyOn(gui.workspace, 'setLocale').mockImplementation(() => {
            callOrder.push('workspace');
        });

        gui.setLocale('de');

        expect(callOrder).toEqual(['extensions', 'workspace']);
    });
});
