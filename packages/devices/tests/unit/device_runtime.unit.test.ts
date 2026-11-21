import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@wailsio/runtime', () => ({
    Call: {
        ByID: vi.fn().mockResolvedValue([])
    },
    CancellablePromise: Promise,
    Create: {
        Nullable: (fn: (v: unknown) => unknown) => (val: unknown) => (val ? fn(val) : null),
        Array: (fn: (v: unknown) => unknown) => (val: unknown) => (Array.isArray(val) ? val.map(fn) : []),
        Map: (_k: unknown, _v: unknown) => (val: unknown) => (val ? val : {}),
        Any: (val: unknown) => val
    }
}));

vi.mock('../../src/bindings/ardublocks/packages/devices/backend/devicecatalogservice.js', () => ({
    ListAll: vi.fn().mockResolvedValue([]),
    GetDeviceByFqbn: vi.fn().mockResolvedValue(null)
}));

import { DeviceRuntime } from '../../src/frontend/DeviceRuntime';
import { Device } from '../../src/types';

describe('DeviceRuntime Unit Tests', () => {
    let runtime: DeviceRuntime;

    const mockDevices = [
        Device.fromJson({
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'Uno',
            manufacturer: 'Arduino',
            pins: [],
            capabilities: [],
            vendors: []
        }),
        Device.fromJson({
            fqbn: 'arduino:avr:mega',
            name: 'Arduino Mega',
            description: 'Mega',
            manufacturer: 'Arduino',
            pins: [],
            capabilities: [],
            vendors: []
        })
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        runtime = new DeviceRuntime();
        (runtime as unknown as { client: { list: () => Promise<Device[]>; getByFqbn: () => Promise<Device | null> } }).client = {
            list: vi.fn().mockResolvedValue(mockDevices),
            getByFqbn: vi.fn().mockResolvedValue(null)
        };
    });

    it('initializes and loads devices into internal registry', async () => {
        await runtime.init({});

        const devices = await runtime.listDevices();
        expect(devices).toHaveLength(2);
        expect(devices[0].getFQBN()).toBe('arduino:avr:uno');
    });

    it('fetches device by FQBN', async () => {
        await runtime.init({});

        const dev = await runtime.getDeviceByFqbn('arduino:avr:uno');
        expect(dev).toBeDefined();
        expect(dev?.getName()).toBe('Arduino Uno');

        const notFound = await runtime.getDeviceByFqbn('non:existent');
        expect(notFound).toBeUndefined();
    });

    it('gets current device', async () => {
        await runtime.init({});
        expect(runtime.getCurrentDevice()).toBeUndefined();
    });
});
