import { Device, VendorInfo } from '@/shared/types/Devices';

export class DeviceRegistry {
    private static devices: Map<string, Device> = new Map();
    private static currentDevice: Device | null = null;

    static loadDevices(devices: Device[]) {
        if (devices.length === 0) {
            console.warn('No devices found in registry');
            return;
        }
        devices.forEach(device => this.devices.set(device.getFQBN(), device));
    }

    private static getDevice(fqbn: string): Device | null {
        const device = this.devices.get(fqbn);
        if (!device) {
            console.warn(`Device with FQBN ${fqbn} not found in registry`);
            return null;
        }
        return device;
    }

    static hasDevice(fqbn: string): boolean {
        return this.devices.has(fqbn);
    }

    static setCurrentDevice(fqbn: string) {
        const device = this.getDevice(fqbn);
        if (!device) {
            console.warn(`Cannot set current device. Device with FQBN ${fqbn} not found.`);
            return false;
        }
        this.currentDevice = device;
    }

    static getCurrentDevice(): Device | null {
        if (!this.currentDevice) {
            console.warn('No current device set');
            return null;
        }
        return this.currentDevice;
    }

    static getFQBNForDevice(vendorInfo: VendorInfo): string | null {
        for (const device of this.devices.values()) {
            if (device.getVendors().some(vendor => vendor.vendorId === vendorInfo.vendorId && vendor.productId === vendorInfo.productId)) {
                return device.getFQBN();
            }
        }
        console.warn(`No matching device found for vendorId ${vendorInfo.vendorId} and productId ${vendorInfo.productId}`);
        return null;
    }
}

export default DeviceRegistry;
