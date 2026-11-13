import { describe, it, expect, beforeEach } from 'vitest';
import DeviceRegistry from '../../src/frontend/DeviceRegistry';
import { Device } from '../../src/types';

describe('DeviceRegistry Unit Tests', () => {
    let registry: DeviceRegistry;

    const unoData = {
        fqbn: 'arduino:avr:uno',
        name: 'Arduino Uno',
        description: 'Classic Uno board',
        manufacturer: 'Arduino',
        pins: [],
        capabilities: ['digital', 'analog'],
        vendors: [
            { vendorId: '0x2341', productId: '0x0043' },
            { vendorId: '0x2341', productId: '0x0001' }
        ]
    };

    const nanoData = {
        fqbn: 'arduino:avr:nano',
        name: 'Arduino Nano',
        description: 'Compact Nano board',
        manufacturer: 'Arduino',
        pins: [],
        capabilities: ['digital', 'analog'],
        vendors: [
            { vendorId: '0x0403', productId: '0x6001' }
        ]
    };

    beforeEach(() => {
        registry = new DeviceRegistry();
    });

    describe('Loading and Querying Devices', () => {
        it('loads devices from raw DeviceData JSON objects', () => {
            registry.loadDevices([unoData, nanoData]);

            expect(registry.getLoadedDevices()).toHaveLength(2);
            expect(registry.hasDevice('arduino:avr:uno')).toBe(true);
            expect(registry.hasDevice('arduino:avr:nano')).toBe(true);
            expect(registry.hasDevice('esp32:esp32:esp32da')).toBe(false);
        });

        it('loads devices from Device instances', () => {
            const devInstance = Device.fromJson(unoData);
            registry.loadDevices([devInstance]);

            expect(registry.getLoadedDevices()).toHaveLength(1);
            const dev = registry.getDevice('arduino:avr:uno');
            expect(dev).toBeDefined();
            expect(dev?.getName()).toBe('Arduino Uno');
        });

        it('handles empty device list gracefully', () => {
            registry.loadDevices([]);
            expect(registry.getLoadedDevices()).toHaveLength(0);
        });
    });

    describe('Current Device Management', () => {
        it('sets and retrieves current device', () => {
            registry.loadDevices([unoData, nanoData]);

            expect(registry.getCurrentDevice()).toBeUndefined();
            expect(registry.peekCurrentDevice()).toBeUndefined();

            registry.setCurrentDevice('arduino:avr:uno');
            expect(registry.getCurrentDevice()?.getFQBN()).toBe('arduino:avr:uno');
            expect(registry.peekCurrentDevice()?.getName()).toBe('Arduino Uno');
        });

        it('throws error when setting non-existent device as current', () => {
            registry.loadDevices([unoData]);

            expect(() => {
                registry.setCurrentDevice('non:existent:fqbn');
            }).toThrow('Cannot set current device. Device with FQBN non:existent:fqbn not found.');
        });
    });

    describe('Vendor Info Auto-Detection', () => {
        it('finds FQBN matching vendor and product IDs', () => {
            registry.loadDevices([unoData, nanoData]);

            const fqbn = registry.getFQBNForDevice({ vendorId: '0x2341', productId: '0x0043' });
            expect(fqbn).toBe('arduino:avr:uno');

            const nanoFqbn = registry.getFQBNForDevice({ vendorId: '0x0403', productId: '0x6001' });
            expect(nanoFqbn).toBe('arduino:avr:nano');
        });

        it('returns undefined when no matching vendor info is found', () => {
            registry.loadDevices([unoData]);

            const fqbn = registry.getFQBNForDevice({ vendorId: '0x9999', productId: '0x9999' });
            expect(fqbn).toBeUndefined();
        });
    });
});
