import { Device, DevicePin, PinType } from './definition';

export class DeviceRegistry {
    private static devices: Map<string, Device> = new Map();
    private static currentDevice: Device | null = null;

    static async loadDevice(deviceId: string, definitionPath?: string): Promise<Device> {
        if (this.devices.has(deviceId)) {
            this.currentDevice = this.devices.get(deviceId)!;
            return this.currentDevice;
        }

        const device = await this.fetchDeviceDefinition(deviceId, definitionPath);
        this.devices.set(deviceId, device);
        this.currentDevice = device;
        return device;
    }

    private static async fetchDeviceDefinition(deviceId: string, definitionPath?: string): Promise<Device> {
        const url = definitionPath || `../devices/${await this.convertIdToPath(deviceId)}/definition.json`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to load device definition from ${url}`);
        return response.json().then(value => Device.fromJson(value));
    }

    private static async convertIdToPath(deviceId: string): Promise<string> {
        const parts = deviceId.split(':');
        if (parts.length <= 0) throw new Error('Invalid device ID format.');
        if (parts.length <= 2) {
            return parts.join('/');
        }
        return `${parts[0]}/${parts[parts.length - 1]}`;
    }

    static getCurrentDevice(): Device | null {
        return this.currentDevice;
    }

    static getDeviceById(deviceId: string): Device | null {
        return this.devices.get(deviceId) || null;
    }

    static getAllPins(): DevicePin[] {
        if (!this.currentDevice) return [];
        return this.currentDevice.getPins();
    }

    static getPinByType(type: PinType): DevicePin[] {
        if (!this.currentDevice) return [];
        return this.currentDevice.getPins().filter(pin => pin.type.includes(type));
    }
}

export default DeviceRegistry;
