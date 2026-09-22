import type { ArduinoRuntime } from "@/features/arduino-cli/frontend";
import type { EventBus } from "./EventBus";
import type { Board, Port, SerialDataCallback } from "@/features";
import type { SerialOptions } from "@/contracts/types/ArduinoService";

/**
 * Controller responsible for managing interactions with the Arduino CLI,
 * handling compilation, uploading, serial communication, and library/platform management.
 */
export class ArduinoController {
    /**
     * Creates an ArduinoController instance.
     * @param runtime - The underlying Arduino CLI runtime.
     * @param eventBus - The event bus to broadcast serial data.
     */
    constructor(private runtime: ArduinoRuntime, private eventBus: EventBus) {
        runtime.onSerialDataRecieved((data) => {
            this.eventBus.emit("serialDataReceived", data)
        })
    }

    /**
     * Compiles the given Arduino code for a specific board.
     * @param code - The C++ code string.
     * @param board - The target board configuration.
     */
    compile(code: string, board: Board) {
        return this.runtime.compileCode(code, board)
    }

    /**
     * Uploads a compiled sketch to a connected board.
     * @param buildPath - The path where the compiled binaries are located.
     * @param board - The target board and port configuration.
     */
    upload(buildPath: string, board: Board & Port) {
        return this.runtime.uploadCode(buildPath, board)
    }

    /**
     * Checks if the Arduino runtime is properly initialized and ready.
     */
    isReady() {
        return this.runtime.isReady()
    }

    isSerialSupported() {
        return this.runtime.isSerialSupported()
    }

    /**
     * Opens a serial connection to the board.
     * @param onData - Callback triggered when serial data is received.
     * @param options - Serial connection options.
     */
    openSerial(onData: SerialDataCallback, options?: SerialOptions) {
        this.eventBus.on('serialDataReceived', onData);
        return this.runtime.openSerial(options)
    }

    /**
     * Closes the active serial connection.
     */
    closeSerial() {
        return this.runtime.closeSerial();
    }

    /**
     * Sends a data string over the open serial connection.
     * @param data - The string to send.
     */
    sendSerial(data:string) {
        return this.runtime.sendSerial(data)
    }

    /**
     * Lists installed Arduino libraries.
     */
    listLibraries() {
        return this.runtime.listLibraries()
    }

    /**
     * Installs an Arduino library by its name/ID and optional version.
     */
    installLibrary(libraryId: string, version?: string) {
        return this.runtime.installLibrary(libraryId, version)
    }

    /**
     * Uninstalls an Arduino library by its name/ID.
     */
    uninstallLibrary(libraryId: string) {
        return this.runtime.uninstallLibrary(libraryId)
    }

    /**
     * Checks if any installed Arduino libraries can be upgraded.
     */
    areLibrariesUpgradable() {
        return this.runtime.areLibrariesUpgradable()
    }

    /**
     * Upgrades all updatable Arduino libraries.
     */
    upgradeAllLibraries() {
        return this.runtime.upgradeAllLibraries()
    }

    /**
     * Lists installed Arduino hardware platforms (cores).
     */
    listPlatforms() {
        return this.runtime.listPlatforms()
    }

    /**
     * Installs an Arduino hardware platform using its FQBN or identifier.
     */
    installPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(":") !== platformOrFqbn.lastIndexOf(":")) {
            const [platformName, architecture] = platformOrFqbn.split(":");
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.installPlatform(platformOrFqbn)
    }

    /**
     * Uninstalls an Arduino hardware platform using its FQBN or identifier.
     */
    uninstallPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(':') !== platformOrFqbn.lastIndexOf(':')) {
            const [platformName, architecture] = platformOrFqbn.split(':');
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.uninstallPlatform(platformOrFqbn)
    }

    /**
     * Checks if any installed hardware platforms can be upgraded.
     */
    arePlatformsUpgradable() {
        return this.runtime.arePlatformsUpgradable()
    }

    /**
     * Upgrades all updatable Arduino hardware platforms.
     */
    upgradeAllPlatforms() {
        return this.runtime.upgradeAllPlatforms()
    }
}
