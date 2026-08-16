/**
 * The pin type of the {@link DevicePin}. 
 * This is used to determine if the pin is available for a specific block type.
 */
export enum PinType {
    DIGITAL = 'digital',
    ANALOG = 'analog',
    PWM = 'pwm',
    SPECIAL = 'special'
}

/**
 * Represents a pin on a device, including its ID, type(s), and an optional label.
 */
export interface DevicePin {
    /** The ID of the pin used in code generation */
    pinId: number | string;
    /** The {@link PinType|type}(s) of the pin */
    type: PinType[];
    /** An optional label for the pin, used for display purposes. If not provided, the pin ID should be used. */
    label?: string;
}

/**
 * Represents vendor information for a device, including the vendor ID and product ID.
 * @see {@link https://usb.org/developers} for more information on vendor IDs.
 */
export interface VendorInfo {
    /** The ID of the vendor either in hexadecimal or decimal format */
    vendorId: string;
    /** The ID of the product either in hexadecimal or decimal format */
    productId: string;
}

/**
 * Represents the data structure for a device, including its {@link fqbn|fully qualified board name (FQBN)}, {@link name}, {@link description}, {@link pins}, {@link capabilities}, {@link manufacturer}, and {@link vendors|vendor information}.
 * This interface is used for deserializing device data from JSON.
 * @see {@link Device} for the class representation of a device.
 */
export interface DeviceData {
    fqbn: string;
    name: string;
    description: string;
    pins: DevicePin[];
    capabilities: string[];
    manufacturer: string;
    vendors: VendorInfo[];
}

/**
 * Represents a device with its properties and methods to access them. The device includes information such as its {@link fqbn|fully qualified board name (FQBN)}, {@link name}, {@link description}, {@link pins}, {@link capabilities}, {@link manufacturer}, and {@link vendors|vendor information}.
 * The class provides a static method {@link fromJson} to create an instance of {@link Device} from a JSON object that conforms to the {@link DeviceData} interface.
 * @see {@link DeviceData} for the data structure used for deserialization.
 */
export class Device {
    protected fqbn: string;
    protected name: string;
    protected manufacturer?: string;
    protected description: string;
    protected pins: DevicePin[];
    protected capabilities: string[];
    protected vendors: VendorInfo[];
    // FUTURE: device svg (either string or svg type) for pin usage

    /**
     * Creates a new instance of the {@link Device} class with the specified properties.
     * @param fqbn - The fully qualified board name (FQBN) of the device, used for code generation and identification. It should be unique across all devices.
     * @param name - The display name of the device, used for showing in the UI. It does not need to be unique.
     * @param description - A brief description of the device, providing additional information about its features or use cases.
     * @param pins - An array of {@link DevicePin} objects representing the pins available on the device, including their IDs, types, and optional labels.
     * @param capabilities - An array of strings representing the capabilities of the device, such as supported communication protocols, sensors, or other features that can be used in blocks.
     * @param manufacturer - The name of the manufacturer of the device, which can be used for display purposes or to filter devices by manufacturer.
     * @param vendors - An array of {@link VendorInfo} objects containing vendor and product IDs, which can be used for device detection and identification when connected to a computer.
     */
    constructor(fqbn: string, name: string, description: string, pins: DevicePin[], capabilities: string[], manufacturer: string, vendors: VendorInfo[]) {
        this.fqbn = fqbn;
        this.name = name;
        this.description = description;
        this.pins = pins;
        this.capabilities = capabilities;
        this.manufacturer = manufacturer;
        this.vendors = vendors;
    }

    /**
     * Creates a new instance of the {@link Device} class from a JSON object following the {@link DeviceData} interface.
     * @param data - A JSON object conforming to the {@link DeviceData} interface, containing the properties of the device to be created. This method will deserialize the JSON data and create an instance of the {@link Device} class with the corresponding properties.
     * @returns An instance of the {@link Device} class initialized with the data from the JSON object.
     */
    static fromJson(data: DeviceData): Device {
        return new Device(data.fqbn, data.name, data.description, data.pins, data.capabilities, data.manufacturer, data.vendors);
    }

    /**
     * Converts the {@link Device} instance into a JSON object conforming to the {@link DeviceData} interface.
     * @returns A {@link DeviceData} object representing the device.
     */
    toJSON(): DeviceData {
        return {
            fqbn: this.fqbn,
            name: this.name,
            description: this.description,
            pins: this.pins,
            capabilities: this.capabilities,
            manufacturer: this.manufacturer ?? '',
            vendors: this.vendors
        };
    }

    /**
     * Gets the pins available on the device.
     * @returns An array of {@link DevicePin} objects.
     */
    getPins(): DevicePin[] {
        return this.pins;
    }

    /**
     * Gets the display name of the device.
     * @returns The name of the device.
     */
    getName(): string {
        return this.name;
    }

    /**
     * Gets the description of the device.
     * @returns A brief description of the device.
     */
    getDescription(): string {
        return this.description;
    }

    /**
     * Gets the fully qualified board name (FQBN) of the device.
     * @returns The FQBN string.
     */
    getFQBN(): string {
        return this.fqbn;
    }

    /**
     * Gets the manufacturer of the device, if available.
     * @returns The manufacturer name or undefined.
     */
    getManufacturer(): string | undefined {
        return this.manufacturer;
    }

    /**
     * Gets the vendor information for the device.
     * @returns An array of {@link VendorInfo} objects.
     */
    getVendors(): VendorInfo[] {
        return this.vendors;
    }

    /**
     * Gets the capabilities of the device.
     * @returns An array of strings representing the capabilities.
     */
    getCapabilities(): string[] {
        return this.capabilities;
    }
}
