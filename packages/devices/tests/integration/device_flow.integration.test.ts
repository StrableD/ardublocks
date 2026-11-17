import { describe, it, expect, beforeEach } from 'vitest';
import { DeviceClient } from '../../src/frontend/DeviceClient.js';
import { Device } from '../../src/types.js';
import { MockWailsIPCBridge } from '../../../../tests/harness/ipc-bridge.js';
import { VirtualDeviceCatalog, type VirtualDeviceDefinition } from '../../../../tests/harness/virtual-device-catalog.js';

describe('Device Flow Integration (Virtual Harness)', () => {
    let bridge: MockWailsIPCBridge;
    let virtualCatalog: VirtualDeviceCatalog;
    let client: DeviceClient;

    beforeEach(() => {
        bridge = new MockWailsIPCBridge();
        virtualCatalog = new VirtualDeviceCatalog(bridge);
        client = new DeviceClient();
    });

    it('lists all registered devices from virtual catalog', async () => {
        const devices = await client.list();
        expect(devices.length).toBeGreaterThanOrEqual(4);

        for (const device of devices) {
            expect(device).toBeInstanceOf(Device);
            expect(device.getFQBN()).toBeDefined();
            expect(device.getName()).toBeDefined();
        }

        const uno = devices.find(d => d.getFQBN() === 'arduino:avr:uno');
        expect(uno).toBeDefined();
        expect(uno?.getName()).toBe('Arduino Uno');
    });

    it('fetches a device by FQBN with full pin and capability data', async () => {
        const device = await client.getByFqbn('arduino:avr:uno');
        expect(device).toBeInstanceOf(Device);
        expect(device?.getFQBN()).toBe('arduino:avr:uno');
        expect(device?.getName()).toBe('Arduino Uno');
        expect(device?.getManufacturer()).toBe('Arduino');

        // Verify pins
        const pins = device?.getPins() || [];
        expect(pins.length).toBeGreaterThanOrEqual(5);
        expect(pins.some(p => p.name === 'D13')).toBe(true);

        // Verify capabilities
        const capabilities = device?.getCapabilities() || [];
        expect(capabilities).toContain('serial');
        expect(capabilities).toContain('pwm');
    });

    it('fetches an ESP32 board and verifies wireless capabilities', async () => {
        const esp32 = await client.getByFqbn('esp32:esp32:esp32');
        expect(esp32).toBeInstanceOf(Device);
        expect(esp32?.getFQBN()).toBe('esp32:esp32:esp32');
        expect(esp32?.getCapabilities()).toContain('wifi');
        expect(esp32?.getCapabilities()).toContain('bluetooth');
    });

    it('returns null when fetching a non-existent device by FQBN', async () => {
        const device = await client.getByFqbn('non:existent:device');
        expect(device).toBeNull();
    });

    it('reflects dynamically added device in catalog queries', async () => {
        const customDevice: VirtualDeviceDefinition = {
            fqbn: 'custom:rp2040:pico',
            name: 'Raspberry Pi Pico',
            description: 'RP2040 microcontroller board',
            manufacturer: 'Raspberry Pi',
            architecture: 'rp2040',
            pins: [
                { name: 'GP25', type: 'digital', capabilities: ['digital', 'led'] }
            ],
            capabilities: ['serial', 'pwm', 'adc', 'i2c', 'spi'],
            vendors: [{ vendorId: '0x2E8A', productId: '0x0005' }]
        };

        virtualCatalog.addDevice(customDevice);

        const fetched = await client.getByFqbn('custom:rp2040:pico');
        expect(fetched).toBeInstanceOf(Device);
        expect(fetched?.getName()).toBe('Raspberry Pi Pico');

        const all = await client.list();
        expect(all.some(d => d.getFQBN() === 'custom:rp2040:pico')).toBe(true);
    });
});
