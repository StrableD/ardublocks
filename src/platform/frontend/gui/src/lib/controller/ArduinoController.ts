import type { ArduinoRuntime } from "@/features/arduino-cli/frontend";
import type { EventBus } from "./EventBus";
import type { Board, Port, SerialDataCallback } from "@/features";
import type { SerialOptions } from "@/contracts/types/ArduinoService";

/**
 * Controller for interacting with the Arduino CLI runtime.
 * Handles compiling, uploading, and managing libraries/platforms.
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
     * Compiles the given code for a specific board.
     * 
     * @param code - The source code to compile.
     * @param board - The board configuration to compile for.
     * @returns A promise resolving to the compilation result.
     */
    compile(code: string, board: Board) {
        return this.runtime.compileCode(code, board)
    }

    /**
     * Uploads the compiled code to a specific board and port.
     * 
     * @param buildPath - The path to the compiled build directory or file.
     * @param board - The board and port configuration.
     * @returns A promise resolving to the upload result.
     */
    upload(buildPath: string, board: Board & Port) {
        return this.runtime.uploadCode(buildPath, board)
    }

    /**
     * Checks if the Arduino runtime is ready.
     * 
     * @returns A boolean indicating readiness.
     */
    isReady() {
        return this.runtime.isReady()
    }

    isSerialSupported() {
        return this.runtime.isSerialSupported()
    }

    /**
     * Opens a serial connection.
     * 
     * @param onData - Callback executed when serial data is received.
     * @param options - Serial connection options (e.g., baudrate, port).
     * @returns A promise resolving when the serial connection is opened.
     */
    openSerial(onData: (data: string) => void, options?: SerialOptions) {
        this.eventBus.on('serialDataReceived', onData);
        return this.runtime.openSerial(options)
    }

    /**
     * Closes the active serial connection.
     * 
     * @returns A promise resolving when the serial connection is closed.
     */
    closeSerial() {
        return this.runtime.closeSerial();
    }

    /**
     * Sends data over the active serial connection.
     * 
     * @param data - The string data to send.
     * @returns A promise resolving when the data is sent.
     */
    sendSerial(data: string) {
        return this.runtime.sendSerial(data)
    }

    /**
     * Lists all installed libraries.
     * 
     * @returns A promise resolving to a list of libraries.
     */
    listLibraries() {
        return this.runtime.listLibraries()
    }

    /**
     * Installs a specific library.
     * 
     * @param libraryId - The ID/name of the library to install.
     * @param version - The specific version to install (optional).
     * @returns A promise resolving when the library is installed.
     */
    installLibrary(libraryId: string, version?: string) {
        return this.runtime.installLibrary(libraryId, version)
    }

    /**
     * Uninstalls a specific library.
     * 
     * @param libraryId - The ID/name of the library to uninstall.
     * @returns A promise resolving when the library is uninstalled.
     */
    uninstallLibrary(libraryId: string) {
        return this.runtime.uninstallLibrary(libraryId)
    }

    /**
     * Checks if any installed libraries have available upgrades.
     * 
     * @returns A promise resolving to a boolean indicating if upgrades are available.
     */
    areLibrariesUpgradable() {
        return this.runtime.areLibrariesUpgradable()
    }

    /**
     * Upgrades all installed libraries to their latest versions.
     * 
     * @returns A promise resolving when libraries are upgraded.
     */
    upgradeAllLibraries() {
        return this.runtime.upgradeAllLibraries()
    }

    /**
     * Lists all installed platforms (boards).
     * 
     * @returns A promise resolving to a list of platforms.
     */
    listPlatforms() {
        return this.runtime.listPlatforms()
    }

    /**
     * Installs a specific platform.
     * 
     * @param platformOrFqbn - The platform name or FQBN to install.
     * @returns A promise resolving when the platform is installed.
     */
    installPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(":") !== platformOrFqbn.lastIndexOf(":")) {
            const [platformName, architecture] = platformOrFqbn.split(":");
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.installPlatform(platformOrFqbn)
    }

    /**
     * Uninstalls a specific platform.
     * 
     * @param platformOrFqbn - The platform name or FQBN to uninstall.
     * @returns A promise resolving when the platform is uninstalled.
     */
    uninstallPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(':') !== platformOrFqbn.lastIndexOf(':')) {
            const [platformName, architecture] = platformOrFqbn.split(':');
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.uninstallPlatform(platformOrFqbn)
    }

    /**
     * Checks if any installed platforms have available upgrades.
     * 
     * @returns A promise resolving to a boolean indicating if platform upgrades are available.
     */
    arePlatformsUpgradable() {
        return this.runtime.arePlatformsUpgradable()
    }

    /**
     * Upgrades all installed platforms to their latest versions.
     * 
     * @returns A promise resolving when platforms are upgraded.
     */
    upgradeAllPlatforms() {
        return this.runtime.upgradeAllPlatforms()
    }
}
