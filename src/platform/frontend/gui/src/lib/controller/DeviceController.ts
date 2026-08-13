import type { DeviceRuntime } from "@/features/devices/frontend";
import type { EventBus } from "./EventBus";
import type { ArduinoRuntime } from "@/features/arduino-cli/frontend";

export class DeviceController {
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

    async listAvailableDevices() {
        const loadedDevices = await this.listDevices();
        const installedBoards = await this.arduinoRuntime.listInstalledDevices();
        const availableDevices = loadedDevices.filter(device => installedBoards.find(board => board.fqbn === device.getFQBN() || board.name === device.getName()));

        return availableDevices;
    }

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

    listDevices() {
        return this.runtime.listDevices();
    }

    getDevice(fqbn: string) {
        return this.runtime.getDeviceByFqbn(fqbn);
    }

    setCurrentDevice(fqbn: string) {
        this.runtime.setCurrentDevice(fqbn);
    }
}