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

export interface VendorInfo {
    vendorId: string;
    productId: string;
}

export interface DeviceData {
    fqbn: string;
    name: string;
    description: string;
    pins: DevicePin[];
    capabilities: string[];
    manufacturer: string;
    vendors: VendorInfo[];
}

export class Device {
    protected fqbn: string;
    protected name: string;
    protected manufacturer?: string;
    protected description: string;
    protected pins: DevicePin[];
    protected capabilities: string[];
    protected vendors: VendorInfo[];

    constructor(fqbn: string, name: string, description: string, pins: DevicePin[], capabilities: string[], manufacturer: string, vendors: VendorInfo[]) {
        this.fqbn = fqbn;
        this.name = name;
        this.description = description;
        this.pins = pins;
        this.capabilities = capabilities;
        this.manufacturer = manufacturer;
        this.vendors = vendors;
    }

    static fromJson(data: DeviceData): Device {
        return new Device(data.fqbn, data.name, data.description, data.pins, data.capabilities, data.manufacturer, data.vendors);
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
    getFQBN(): string {
        return this.fqbn;
    }
    getManufacturer(): string | undefined {
        return this.manufacturer;
    }
    getVendors(): VendorInfo[] {
        return this.vendors;
    }
    getCapabilities(): string[] {
        return this.capabilities;
    }
}
