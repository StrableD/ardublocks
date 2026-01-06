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

export abstract class Device {
    protected abstract id: string;
    protected abstract name: string;
    protected abstract manufacturer?: string;
    protected abstract description: string;
    protected abstract pins: DevicePin[];
    protected abstract capabilities: string[];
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
