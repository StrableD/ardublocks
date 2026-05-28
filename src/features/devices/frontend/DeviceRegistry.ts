import { Device, type DeviceData, VendorInfo } from '@/contracts/types/Devices';

/**
 * Registry for managing available devices and the currently selected device.
 * Provides methods to load devices, set/get the current device, and find devices by vendor info.
 * This is used by the frontend to keep track of connected devices and their capabilities.
 * The registry is populated from the backend and can be updated as new devices are detected.
 * It also provides utility methods to find devices based on vendor information, which is useful for auto-detection.
 * The registry is designed to be simple and efficient, using a Map for quick lookups by FQBN.
 */
export class DeviceRegistry {
    private devices: Map<string, Device> = new Map();
    private currentDevice?: Device = undefined;

    /**
     * Loads an array of devices into the registry.
     * @param devices - An {@link Array} of {@link Device}s to be loaded in the registry
     */
    loadDevices(devices: Array<Device | DeviceData>) {
        if (devices.length === 0) {
            // eslint-disable-next-line no-console
            console.warn('No devices found in registry'); //TODO: Replace with frontend logger and then remove eslint disable comment
            return;
        }
        devices.forEach(device => {
            const normalized = device instanceof Device ? device : Device.fromJson(device);
            this.devices.set(normalized.getFQBN(), normalized);
        });
    }

    /**
     * Gets a device by its Fully Qualified Board Name (FQBN).
     * @param fqbn - The FQBN to get the {@link Device} for
     * @returns The {@link Device} corresponding to the given FQBN, or null if not found
     */
    getDevice(fqbn: string) {
        const device = this.devices.get(fqbn);
        if (device === undefined) {
            // eslint-disable-next-line no-console
            console.warn(`Device with FQBN ${fqbn} not found in registry`); //TODO: Replace with frontend logger and then remove eslint disable comment
        }
        return device;
    }

    /**
     * Checks if a device with the given FQBN exists in the registry.
     * @param fqbn - The FQBN to check for existence in the registry
     * @returns A boolean indicating whether the device exists in the registry
     */
    hasDevice(fqbn: string) {
        return this.devices.has(fqbn);
    }

    /**
     * Sets the current device based on the given FQBN. If the device is not found in the registry, it logs a warning and does not change the current device.
     * @param fqbn - The FQBN of the {@link Device} to set as the current device
     */
    setCurrentDevice(fqbn: string) {
        const device = this.getDevice(fqbn);
        if (!device) {
            throw new Error(`Cannot set current device. Device with FQBN ${fqbn} not found.`);
        }
        this.currentDevice = device;
    }

    /**
     * Gets the currently selected device.
     * @returns The currently selected {@link Device}, or undefined if no device is currently selected
     */
    getCurrentDevice() {
        if (this.currentDevice === undefined) {
            // eslint-disable-next-line no-console
            console.warn('No current device set');//TODO: Replace with frontend logger and then remove eslint disable comment
        }
        return this.currentDevice;
    }

    /**
     * Gets the currently selected device without logging when nothing is selected.
     * This is useful for UI code that polls for pin options during workspace gestures.
     */
    peekCurrentDevice() {
        return this.currentDevice || undefined;
    }

    /**
     * Finds the FQBN for a device based on its vendor information. This is useful for auto-detecting devices when only vendor info is available (e.g., from WebUSB). If no matching device is found, it returns null.
     * @param vendorInfo - The {@link VendorInfo} containing the vendorId and productId to search for in the registry
     * @returns The FQBN of the matching device, or null if no matching device is found in the registry
     */
    getFQBNForDevice(vendorInfo: VendorInfo) {
        for (const device of this.devices.values()) {
            if (device.getVendors().some(vendor => vendor.vendorId === vendorInfo.vendorId && vendor.productId === vendorInfo.productId)) {
                return device.getFQBN();
            }
        }
        // eslint-disable-next-line no-console
        console.warn(`No matching device found for vendorId ${vendorInfo.vendorId} and productId ${vendorInfo.productId}`);//TODO: Replace with frontend logger and then remove eslint disable comment
        return undefined;
    }

    /**
     * Gets an array of all loaded devices in the registry.
     * 
     * @returns An {@link Array} of all loaded {@link Device|Devices} in the registry
     */
    getLoadedDevices() {
        return Array.from(this.devices.values());
    }
}

export default DeviceRegistry;
