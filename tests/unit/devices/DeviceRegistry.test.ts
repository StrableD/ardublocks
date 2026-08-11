import { Device, PinType } from '@src/contracts/types/Devices';
import DeviceRegistry from '@src/features/devices/frontend/DeviceRegistry';
import { logger } from '@src/features/logging/frontend';

function createDevice(fqbn: string, vendorId = '9025', productId = '1a86') {
    return Device.fromJson({
        fqbn,
        name: fqbn,
        description: 'test device',
        pins: [{ pinId: 1, type: [PinType.DIGITAL] }],
        capabilities: ['serial'],
        manufacturer: 'Test Corp',
        vendors: [{ vendorId, productId }]
    });
}

describe('DeviceRegistry', () => {
    const registry = new DeviceRegistry();

    beforeEach(() => {
        (registry as unknown as { devices: Map<string, Device>; currentDevice: Device | undefined }).devices.clear();
        (registry as unknown as { devices: Map<string, Device>; currentDevice: Device | undefined }).currentDevice = undefined;
    });

    it('loads and resolves devices by FQBN', () => {
        const device = createDevice('arduino:avr:uno');

        registry.loadDevices([device]);

        expect(registry.hasDevice('arduino:avr:uno')).toBe(true);
        expect(registry.getDevice('arduino:avr:uno')).toBe(device);
        expect(registry.getLoadedDevices()).toEqual([device]);
    });

    it('supports current-device selection and vendor lookups', () => {
        const device = createDevice('arduino:avr:nano', '2341', '0043');

        registry.loadDevices([device]);
        registry.setCurrentDevice('arduino:avr:nano');

        expect(registry.getCurrentDevice()).toBe(device);
        expect(registry.getFQBNForDevice({ vendorId: '2341', productId: '0043' })).toBe('arduino:avr:nano');
    });

    it('exposes the current device without logging when nothing is selected', () => {
        const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => undefined as any);

        expect(registry.peekCurrentDevice()).toBeUndefined();
        expect(warnSpy).not.toHaveBeenCalled();
    });

    it('returns null and warns for missing devices', () => {
        const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => undefined as any);

        expect(registry.getDevice('missing:fqbn')).toBeUndefined();
        expect(() => registry.setCurrentDevice('missing:fqbn')).toThrow('Cannot set current device');
        expect(registry.getCurrentDevice()).toBeUndefined();
        expect(registry.getFQBNForDevice({ vendorId: '1111', productId: '2222' })).toBeUndefined();
        expect(warnSpy).toHaveBeenCalled();
    });


    it('keeps the latest device for duplicate FQBNs', () => {
        const first = createDevice('arduino:avr:uno', '1000', '1000');
        const second = createDevice('arduino:avr:uno', '2000', '2000');

        registry.loadDevices([first, second]);

        expect(registry.getDevice('arduino:avr:uno')).toBe(second);
        expect(registry.getFQBNForDevice({ vendorId: '2000', productId: '2000' })).toBe('arduino:avr:uno');
    });
});