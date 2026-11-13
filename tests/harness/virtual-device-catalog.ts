import type { MockWailsIPCBridge } from './ipc-bridge';

export interface VirtualDeviceDefinition {
    fqbn: string;
    name: string;
    description: string;
    manufacturer: string;
    architecture?: string;
    pins: Array<{
        name: string;
        type: string;
        capabilities: string[];
    }>;
    capabilities: string[];
    vendors: Array<{
        vendorId: string;
        productId: string;
    }>;
}

/**
 * Virtual Device Catalog backend service simulation.
 */
export class VirtualDeviceCatalog {
    private devices: Map<string, VirtualDeviceDefinition> = new Map();

    constructor(private bridge: MockWailsIPCBridge) {
        this.populateDefaults();
        this.registerIpcBindings();
    }

    private populateDefaults(): void {
        this.devices.set('arduino:avr:uno', {
            fqbn: 'arduino:avr:uno',
            name: 'Arduino Uno',
            description: 'The classic Arduino Uno with ATmega328P',
            manufacturer: 'Arduino',
            architecture: 'avr',
            pins: [
                { name: 'D0', type: 'digital', capabilities: ['digital', 'rx'] },
                { name: 'D1', type: 'digital', capabilities: ['digital', 'tx'] },
                { name: 'D2', type: 'digital', capabilities: ['digital', 'interrupt'] },
                { name: 'D3', type: 'digital', capabilities: ['digital', 'pwm', 'interrupt'] },
                { name: 'D13', type: 'digital', capabilities: ['digital', 'led', 'spi_sck'] },
                { name: 'A0', type: 'analog', capabilities: ['analog', 'digital'] }
            ],
            capabilities: ['serial', 'pwm', 'adc', 'i2c', 'spi'],
            vendors: [
                { vendorId: '0x2341', productId: '0x0043' },
                { vendorId: '0x2341', productId: '0x0001' }
            ]
        });

        this.devices.set('arduino:avr:nano', {
            fqbn: 'arduino:avr:nano',
            name: 'Arduino Nano',
            description: 'Compact ATmega328P microcontroller board',
            manufacturer: 'Arduino',
            architecture: 'avr',
            pins: [
                { name: 'D0', type: 'digital', capabilities: ['digital', 'rx'] },
                { name: 'D1', type: 'digital', capabilities: ['digital', 'tx'] },
                { name: 'D13', type: 'digital', capabilities: ['digital', 'led'] },
                { name: 'A0', type: 'analog', capabilities: ['analog', 'digital'] }
            ],
            capabilities: ['serial', 'pwm', 'adc', 'i2c'],
            vendors: [
                { vendorId: '0x0403', productId: '0x6001' },
                { vendorId: '0x1A86', productId: '0x7523' }
            ]
        });

        this.devices.set('arduino:avr:mega', {
            fqbn: 'arduino:avr:mega',
            name: 'Arduino Mega 2560',
            description: 'ATmega2560 board with 54 digital IO pins',
            manufacturer: 'Arduino',
            architecture: 'avr',
            pins: [
                { name: 'D13', type: 'digital', capabilities: ['digital', 'led'] },
                { name: 'A0', type: 'analog', capabilities: ['analog', 'digital'] }
            ],
            capabilities: ['serial', 'pwm', 'adc', 'i2c', 'spi', 'dac'],
            vendors: [{ vendorId: '0x2341', productId: '0x0010' }]
        });

        this.devices.set('esp32:esp32:esp32', {
            fqbn: 'esp32:esp32:esp32',
            name: 'ESP32 Dev Module',
            description: 'Dual-core Wi-Fi & Bluetooth microcontroller',
            manufacturer: 'Espressif',
            architecture: 'esp32',
            pins: [
                { name: 'GPIO2', type: 'digital', capabilities: ['digital', 'led', 'pwm'] },
                { name: 'GPIO4', type: 'digital', capabilities: ['digital', 'adc', 'pwm', 'touch'] },
                { name: 'GPIO21', type: 'digital', capabilities: ['digital', 'i2c_sda'] },
                { name: 'GPIO22', type: 'digital', capabilities: ['digital', 'i2c_scl'] }
            ],
            capabilities: ['wifi', 'bluetooth', 'serial', 'pwm', 'adc', 'dac', 'i2c', 'spi'],
            vendors: [{ vendorId: '0x10C4', productId: '0xEA60' }]
        });
    }

    private registerIpcBindings(): void {
        // DeviceCatalogService numeric method IDs:
        this.bridge.registerMethod(4004813781, () => this.listAll()); // ListAll
        this.bridge.registerMethod(1008630272, fqbn => this.getDeviceByFqbn(fqbn)); // GetDeviceByFqbn
    }

    public async listAll(): Promise<VirtualDeviceDefinition[]> {
        return Array.from(this.devices.values());
    }

    public async getDeviceByFqbn(fqbn: string): Promise<VirtualDeviceDefinition | null> {
        return this.devices.get(fqbn) || null;
    }

    public addDevice(device: VirtualDeviceDefinition): void {
        this.devices.set(device.fqbn, device);
    }

    public removeDevice(fqbn: string): void {
        this.devices.delete(fqbn);
    }

    public clear(): void {
        this.devices.clear();
    }

    public reset(): void {
        this.devices.clear();
        this.populateDefaults();
        this.registerIpcBindings();
    }
}
