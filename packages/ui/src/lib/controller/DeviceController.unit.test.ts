import type { ArduinoRuntime, BoardInfo } from '@ardublocks/arduino-cli/frontend';
import type { DeviceRuntime } from '@ardublocks/devices/frontend';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Device } from '../../../../devices/src/types';
import { DeviceController } from './DeviceController';
import { EventBus } from './EventBus';

describe('DeviceController Unit Tests', () => {
    let mockDeviceRuntime: {
        listDevices: ReturnType<typeof vi.fn>;
        getDeviceByFqbn: ReturnType<typeof vi.fn>;
    };
    let mockArduinoRuntime: {
        installPlatform: ReturnType<typeof vi.fn>;
        listInstalledDevices: ReturnType<typeof vi.fn>;
        listBoards: ReturnType<typeof vi.fn>;
    };
    let eventBus: EventBus;

    const unoDevice = Device.fromJson({
        fqbn: 'arduino:avr:uno',
        name: 'Arduino Uno',
        description: 'Uno description',
        manufacturer: 'Arduino',
        pins: [],
        capabilities: [],
        vendors: []
    });

    const espDevice = Device.fromJson({
        fqbn: 'esp32:esp32:esp32da',
        name: 'ESP32 Dev Module',
        description: 'ESP32 description',
        manufacturer: 'Espressif',
        pins: [],
        capabilities: [],
        vendors: []
    });

    beforeEach(() => {
        eventBus = new EventBus();
        mockDeviceRuntime = {
            listDevices: vi.fn().mockResolvedValue([unoDevice, espDevice]),
            getDeviceByFqbn: vi.fn().mockImplementation((fqbn: string) => {
                if (fqbn === 'arduino:avr:uno') {
                    return Promise.resolve(unoDevice);
                }
                if (fqbn === 'esp32:esp32:esp32da') {
                    return Promise.resolve(espDevice);
                }
                return Promise.resolve(undefined);
            })
        };

        mockArduinoRuntime = {
            installPlatform: vi.fn().mockResolvedValue(undefined),
            listInstalledDevices: vi.fn().mockResolvedValue([{ fqbn: 'arduino:avr:uno', name: 'Arduino Uno' }]),
            listBoards: vi.fn().mockResolvedValue([
                {
                    port: '/dev/ttyACM0',
                    matching: [{ fqbn: 'arduino:avr:uno', name: 'Arduino Uno' }]
                }
            ])
        };
    });

    it('auto-installs platform prefixes for all discovered devices on initialization', async () => {
        new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        await vi.waitFor(() => {
            expect(mockArduinoRuntime.installPlatform).toHaveBeenCalledWith('arduino:avr');
            expect(mockArduinoRuntime.installPlatform).toHaveBeenCalledWith('esp32:esp32');
        });
    });

    it('lists available devices that match installed boards by FQBN or name', async () => {
        const controller = new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        const available = await controller.listAvailableDevices();
        expect(available).toHaveLength(1);
        expect(available[0].getFQBN()).toBe('arduino:avr:uno');
    });

    it('lists connected devices paired with detected hardware ports', async () => {
        const controller = new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        const connected = await controller.listConnectedDevices();
        expect(connected).toHaveLength(1);
        expect(connected[0]?.device?.getFQBN()).toBe('arduino:avr:uno');
        expect(connected[0]?.board?.port).toBe('/dev/ttyACM0');
    });

    it('returns empty array when no connected boards match catalog devices', async () => {
        mockArduinoRuntime.listBoards.mockResolvedValueOnce([
            {
                port: '/dev/ttyUSB99',
                matching: [{ fqbn: 'unknown:platform:board', name: 'Unknown Board' }]
            } as unknown as BoardInfo
        ]);

        const controller = new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        const connected = await controller.listConnectedDevices();
        expect(connected).toEqual([]);
    });

    it('fetches specific device by FQBN', async () => {
        const controller = new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        const dev = await controller.getDevice('arduino:avr:uno');
        expect(dev).toBeDefined();
        expect(dev?.getName()).toBe('Arduino Uno');

        const nonExistent = await controller.getDevice('non:existent:fqbn');
        expect(nonExistent).toBeUndefined();
    });

    it('returns unmatched connected boards when includeUnmatched is true', async () => {
        mockArduinoRuntime.listBoards.mockResolvedValueOnce([
            {
                port: '/dev/ttyUSB0',
                matching: []
            } as unknown as BoardInfo
        ]);

        const controller = new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        const connected = await controller.listConnectedDevices(true);
        expect(connected).toHaveLength(1);
        expect(connected[0]?.board.port).toBe('/dev/ttyUSB0');
        expect(connected[0]?.device).toBeUndefined();
    });

    it('handles null listBoards response gracefully without throwing', async () => {
        mockArduinoRuntime.listBoards.mockResolvedValueOnce(null as unknown as BoardInfo[]);

        const controller = new DeviceController(mockDeviceRuntime as unknown as DeviceRuntime, mockArduinoRuntime as unknown as ArduinoRuntime, eventBus);

        const connected = await controller.listConnectedDevices(true);
        expect(connected).toEqual([]);
    });
});
