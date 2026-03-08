export enum PinType {
    DIGITAL = 'digital',
    ANALOG = 'analog',
    PWM = 'pwm',
    SPECIAL = 'special'
}

export interface DevicePin {
    pinId: number | string;
    type: PinType[];
    label?: string;
}

export class Device {
    protected id: string;
    protected name: string;
    protected manufacturer?: string;
    protected description: string;
    protected pins: DevicePin[];
    protected capabilities: string[];

    constructor(id: string, name: string, description: string, pins: DevicePin[], capabilities: string[], manufacturer?: string) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.pins = pins;
        this.capabilities = capabilities;
        this.manufacturer = manufacturer;
    }

    static fromJson(data: { id: string; name: string; description: string; pins: DevicePin[]; capabilities: string[]; manufacturer?: string }) {
        return new Device(data.id, data.name, data.description, data.pins, data.capabilities, data.manufacturer);
    }

    getPins(): DevicePin[] {
        return this.pins;
    }
    getName(): string {
        return this.name;
    }
    getDescription(): string {
        return this.description;
    }
    getId(): string {
        return this.id;
    }
    getManufacturer(): string | undefined {
        return this.manufacturer;
    }
    getCapabilities(): string[] {
        return this.capabilities;
    }
}
