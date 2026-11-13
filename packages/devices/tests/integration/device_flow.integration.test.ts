import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeviceClient } from '../../src/frontend/DeviceClient.js';
import { DeviceCatalogService } from '../../src/bindings/ardublocks/packages/devices/backend/devicecatalogservice.js';
import { Device } from '../../src/types.js';

vi.mock('@wailsio/runtime', () => ({
    Call: {
        ByID: vi.fn().mockResolvedValue([])
    },
    CancellablePromise: Promise,
    Create: {
        Nullable: (fn: any) => (val: any) => val ? fn(val) : null,
        Array: (fn: any) => (val: any) => Array.isArray(val) ? val.map(fn) : []
    }
}));

vi.mock('../../src/bindings/ardublocks/packages/devices/backend/devicecatalogservice.js', () => {
    return {
        DeviceCatalogService: {
            ListAll: vi.fn(),
            GetDeviceByFqbn: vi.fn()
        }
    };
});

describe('Device Flow Integration', () => {
    let client: DeviceClient;

    beforeEach(() => {
        client = new DeviceClient();
        vi.clearAllMocks();
    });

    it('should list all devices', async () => {
        const mockDeviceData = {
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'The classic Arduino',
            pins: [],
            capabilities: [],
            manufacturer: 'Arduino',
            vendors: []
        };
        
        vi.mocked(DeviceCatalogService.ListAll).mockResolvedValue([mockDeviceData as any]);

        const devices = await client.list();
        expect(devices).toHaveLength(1);
        expect(devices[0]).toBeInstanceOf(Device);
        expect(devices[0].getFQBN()).toBe('arduino:avr:uno');
        expect(DeviceCatalogService.ListAll).toHaveBeenCalledTimes(1);
    });

    it('should fetch a device by FQBN', async () => {
        const mockDeviceData = {
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'The classic Arduino',
            pins: [],
            capabilities: [],
            manufacturer: 'Arduino',
            vendors: []
        };
        
        vi.mocked(DeviceCatalogService.GetDeviceByFqbn).mockResolvedValue(mockDeviceData as any);

        const device = await client.getByFqbn('arduino:avr:uno');
        expect(device).toBeInstanceOf(Device);
        expect(device?.getFQBN()).toBe('arduino:avr:uno');
        expect(DeviceCatalogService.GetDeviceByFqbn).toHaveBeenCalledWith('arduino:avr:uno');
    });

    describe('Edge Cases', () => {
        it('should return null when fetching a non-existent device by FQBN', async () => {
            vi.mocked(DeviceCatalogService.GetDeviceByFqbn).mockResolvedValue(null as any);

            const device = await client.getByFqbn('non:existent:device');
            expect(device).toBeNull();
            expect(DeviceCatalogService.GetDeviceByFqbn).toHaveBeenCalledWith('non:existent:device');
        });
    });
});
