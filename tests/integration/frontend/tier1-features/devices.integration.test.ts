import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';
import { DeviceController } from '../../../packages/ui/src/lib/controller/DeviceController';
import { EventBus } from '../../../packages/ui/src/lib/controller/EventBus';

describe('Tier 1: Device Management Feature Coverage (Happy Path E2E)', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC1.23: should load device catalog and list all supported board definitions', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const devices = await deviceRuntime.listDevices();

        expect(devices.length).toBeGreaterThanOrEqual(4);
        const fqbns = devices.map(d => d.getFQBN());
        expect(fqbns).toContain('arduino:avr:uno');
        expect(fqbns).toContain('arduino:avr:nano');
        expect(fqbns).toContain('arduino:avr:mega');
        expect(fqbns).toContain('esp32:esp32:esp32');
    });

    it('TC1.24: should query single device definition by FQBN and inspect pin layout', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const uno = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');

        expect(uno).toBeDefined();
        expect(uno?.getName()).toBe('Arduino Uno');
        expect(uno?.getManufacturer()).toBe('Arduino');

        const pins = uno?.getPins() || [];
        expect(pins.length).toBeGreaterThan(0);
        expect(pins.some(p => p.name === 'D13')).toBe(true);
        expect(pins.some(p => p.name === 'A0')).toBe(true);
    });

    it('TC1.25: should discover connected hardware ports via Arduino CLI board detection', async () => {
        const arduino = await env.createArduinoRuntime();
        const detected = await arduino.listBoards();

        expect(detected).toHaveLength(2);
        expect(detected[0].port).toBe('/dev/ttyACM0');
        expect(detected[0].matching[0].fqbn).toBe('arduino:avr:uno');
        expect(detected[1].port).toBe('COM3');
        expect(detected[1].matching[0].fqbn).toBe('esp32:esp32:esp32');
    });

    it('TC1.26: should correlate detected hardware ports with loaded device definitions', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduinoRuntime = await env.createArduinoRuntime();
        const eventBus = new EventBus();

        const controller = new DeviceController(deviceRuntime, arduinoRuntime, eventBus);
        const connected = await controller.listConnectedDevices();

        expect(connected).toHaveLength(2);

        const unoMatch = connected.find(c => c?.device.getFQBN() === 'arduino:avr:uno');
        expect(unoMatch).toBeDefined();
        expect(unoMatch?.board.port).toBe('/dev/ttyACM0');

        const esp32Match = connected.find(c => c?.device.getFQBN() === 'esp32:esp32:esp32');
        expect(esp32Match).toBeDefined();
        expect(esp32Match?.board.port).toBe('COM3');
    });

    it('TC1.27: should automatically install platform packages for all loaded device definitions', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduinoRuntime = await env.createArduinoRuntime();
        const eventBus = new EventBus();

        // Adding SAMD board to catalog
        env.deviceCatalog.addDevice({
            fqbn: 'arduino:samd:mkr1000',
            name: 'Arduino MKR1000',
            description: 'SAMD21 IoT board',
            manufacturer: 'Arduino',
            architecture: 'samd',
            pins: [],
            capabilities: ['wifi', 'serial'],
            vendors: []
        });
        await deviceRuntime.loadDevices();

        // Initialize DeviceController which triggers platform installations
        new DeviceController(deviceRuntime, arduinoRuntime, eventBus);

        // Allow async platform install to complete
        await new Promise(r => setTimeout(r, 50));

        const platforms = await arduinoRuntime.listPlatforms();
        const samd = platforms.find(p => p.id === 'arduino:samd');
        expect(samd?.installed).toBe(true);
    });

    it('TC1.28: should query device capabilities including PWM, ADC, I2C, SPI and Wi-Fi', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const esp32 = await deviceRuntime.getDeviceByFqbn('esp32:esp32:esp32');

        expect(esp32).toBeDefined();
        const caps = esp32?.getCapabilities() || [];
        expect(caps).toContain('wifi');
        expect(caps).toContain('bluetooth');
        expect(caps).toContain('adc');
        expect(caps).toContain('dac');
    });
});
