import * as DeviceCatalogService from '../bindings/ardublocks/packages/devices/backend/devicecatalogservice.js';
import { Device, type DeviceData } from '../types.js';

export class DeviceClient {
    async list(): Promise<Device[]> {
        const devices = await DeviceCatalogService.ListAll();
        return devices.map(d => Device.fromJson(d as unknown as DeviceData));
    }

    async getByFqbn(fqbn: string): Promise<Device | null> {
        const device = await DeviceCatalogService.GetDeviceByFqbn(fqbn);
        if (!device) {
            return null;
        }
        return Device.fromJson(device as unknown as DeviceData);
    }
}
