import type { DeviceRuntime } from "@/features/devices/frontend";
import type { EventBus } from "./EventBus";
import type { ArduinoRuntime } from "@/features/arduino-cli/frontend";

/**
 * Controller responsible for managing supported hardware devices,
 * handling connected devices, and auto-installing required platforms.
 */
export class DeviceController {
    /**
     * Creates a DeviceController instance.
     * @param runtime - Device runtime for fetching supported device configurations.
     * @param arduinoRuntime - Arduino runtime to cross-reference installed devices.
     * @param eventBus - Application event bus.
     */
    constructor(
        private runtime: DeviceRuntime,
        private arduinoRuntime: ArduinoRuntime,
        private eventBus: EventBus
    ) {
        runtime.listDevices().then(devices => devices.forEach(
            device => {
                arduinoRuntime.installPlatform(device.getFQBN().split(":").slice(0, 2).join(":"))
            }
        ))
    }

    /**
     * Lists devices that are supported by the application and currently have their
     * required platforms installed in the Arduino runtime.
     */
    async listAvailableDevices() {
        const loadedDevices = await this.listDevices();
        const installedBoards = await this.arduinoRuntime.listInstalledDevices();
        const availableDevices = loadedDevices.filter(device => installedBoards.find(board => board.fqbn === device.getFQBN() || board.name === device.getName()));

        return availableDevices;
    }

    /**
     * Lists devices currently physically connected via USB/Serial that match supported application devices.
     */
    async listConnectedDevices() {
        const connectedBoards = await this.arduinoRuntime.listBoards();
        const loadedDevices = await this.listDevices();
        return loadedDevices
            .map(device => {
                const board = connectedBoards.find(board => board.matching.some(m => m.fqbn === device.getFQBN() || m.name === device.getName()));
                return board ? { device, board } : undefined;
            })
            .filter(c => c !== undefined);
    }

    /**
     * Lists all hardware devices natively supported by the application.
     */
    listDevices() {
        return this.runtime.listDevices();
    }

    /**
     * Retrieves a specific device configuration using its Fully Qualified Board Name (FQBN).
     */
    getDevice(fqbn: string) {
        return this.runtime.getDeviceByFqbn(fqbn);
    }

    /**
     * Sets the currently active hardware device by its FQBN.
     */
    setCurrentDevice(fqbn: string) {
        this.runtime.setCurrentDevice(fqbn);
    }
}