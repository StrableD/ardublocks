import type { ArduinoRuntime } from "@/features/arduino-cli/frontend";
import type { EventBus } from "./EventBus";
import type { Board, Port, SerialDataCallback } from "@/features";
import type { SerialOptions } from "@/contracts/types/ArduinoService";

export class ArduinoController {
    constructor(private runtime: ArduinoRuntime, private eventBus: EventBus) {
        runtime.onSerialDataRecieved((data) => {
            this.eventBus.emit("serialDataReceived", data)
        })
    }

    compile(code: string, board: Board) {
        return this.runtime.compileCode(code, board)
    }

    upload(buildPath: string, board: Board & Port) {
        return this.runtime.uploadCode(buildPath, board)
    }

    isReady() {
        return this.runtime.isReady()
    }

    isSerialSupported() {
        return this.runtime.isSerialSupported()
    }

    openSerial(onData: SerialDataCallback, options?: SerialOptions) {
        this.eventBus.on('serialDataReceived', onData);
        return this.runtime.openSerial(options)
    }

    closeSerial() {
        return this.runtime.closeSerial();
    }

    sendSerial(data:string) {
        return this.runtime.sendSerial(data)
    }

    listLibraries() {
        return this.runtime.listLibraries()
    }

    installLibrary(libraryId: string, version?: string) {
        return this.runtime.installLibrary(libraryId, version)
    }

    uninstallLibrary(libraryId: string) {
        return this.runtime.uninstallLibrary(libraryId)
    }

    areLibrariesUpgradable() {
        return this.runtime.areLibrariesUpgradable()
    }

    upgradeAllLibraries() {
        return this.runtime.upgradeAllLibraries()
    }

    listPlatforms() {
        return this.runtime.listPlatforms()
    }

    installPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(":") !== platformOrFqbn.lastIndexOf(":")) {
            const [platformName, architecture] = platformOrFqbn.split(":");
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.installPlatform(platformOrFqbn)
    }

    uninstallPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(':') !== platformOrFqbn.lastIndexOf(':')) {
            const [platformName, architecture] = platformOrFqbn.split(':');
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.uninstallPlatform(platformOrFqbn)
    }

    arePlatformsUpgradable() {
        return this.runtime.arePlatformsUpgradable()
    }

    upgradeAllPlatforms() {
        return this.runtime.upgradeAllPlatforms()
    }
}