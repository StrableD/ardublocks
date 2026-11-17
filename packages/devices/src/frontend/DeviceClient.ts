import { Device, type DeviceData } from '../types.js';
import * as DeviceCatalogService from '../bindings/ardublocks/packages/devices/backend/devicecatalogservice.js';

export class DeviceClient {
    constructor() {}

    async list(): Promise<Device[]> {
        const devices = await DeviceCatalogService.ListAll();
        return devices.map((d: any) => Device.fromJson(d as DeviceData));
    }

    async getByFqbn(fqbn: string): Promise<Device | null> {
        const device = await DeviceCatalogService.GetDeviceByFqbn(fqbn);
        if (!device) return null;
        return Device.fromJson(device as any as DeviceData);
    }
}
