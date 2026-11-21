import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';
import DeviceRegistry from '../../../packages/devices/src/frontend/DeviceRegistry';
import { Device } from '../../../packages/devices/src/types';

describe('Tier 2: Device Management Boundary & Corner Cases E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC2.26: should return null/undefined when querying non-existent FQBN from catalog', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const nonExistent = await deviceRuntime.getDeviceByFqbn('non:existent:fqbn');

        expect(nonExistent).toBeUndefined();
    });

    it('TC2.27: should throw error when setting current device in registry with unknown FQBN', () => {
        const registry = new DeviceRegistry();
        registry.loadDevices([
            Device.fromJson({
                fqbn: 'arduino:avr:uno',
                name: 'Arduino Uno',
                description: 'Uno',
                manufacturer: 'Arduino',
                pins: [],
                capabilities: [],
                vendors: []
            })
        ]);

        expect(() => {
            registry.setCurrentDevice('invalid:unknown:board');
        }).toThrow('Cannot set current device. Device with FQBN invalid:unknown:board not found.');
    });

    it('TC2.28: should return empty list when no hardware devices or serial ports are connected', async () => {
        const arduino = await env.createArduinoRuntime();

        // Clear all connected ports in test environment
        env.arduinoCLI.removePort('/dev/ttyACM0');
        env.arduinoCLI.removePort('COM3');

        const boards = await arduino.listBoards();
        expect(boards).toEqual([]);
    });

    it('TC2.29: should return undefined when looking up device with non-matching vendor/product IDs', () => {
        const registry = new DeviceRegistry();
        registry.loadDevices([
            Device.fromJson({
                fqbn: 'arduino:avr:uno',
                name: 'Arduino Uno',
                description: 'Uno',
                manufacturer: 'Arduino',
                pins: [],
                capabilities: [],
                vendors: [{ vendorId: '0x2341', productId: '0x0043' }]
            })
        ]);

        const match = registry.getFQBNForDevice({ vendorId: '0x9999', productId: '0x9999' });
        expect(match).toBeUndefined();
    });

    it('TC2.30: should handle empty device catalog without crashing', async () => {
        env.deviceCatalog.clear();
        const deviceRuntime = await env.createDeviceRuntime();

        const devices = await deviceRuntime.listDevices();
        expect(devices).toEqual([]);
    });
});
