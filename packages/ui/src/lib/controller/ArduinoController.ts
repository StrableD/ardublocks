/**
 * @fileoverview Controller managing interactions with the Arduino CLI runtime, including code compilation, board flashing, library/platform package management, and serial communication.
 */

import type { Board, Port, SerialOptions } from '@ardublocks/arduino-cli';
import type { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import type { EventBus } from './EventBus';

/**
 * Controller for interacting with the Arduino CLI runtime.
 * Handles compiling, uploading, and managing libraries/platforms.
 */
export class ArduinoController {
    /**
     * Initializes the ArduinoController and binds incoming serial monitor events to the event bus.
     *
     * @param runtime - Arduino runtime interface for CLI and daemon communications.
     * @param eventBus - Central event bus for dispatching UI notifications.
     */
    constructor(
        private runtime: ArduinoRuntime,
        private eventBus: EventBus
    ) {
        runtime.onSerialDataRecieved(data => {
            this.eventBus.emit('serialDataReceived', data);
        });
    }

    /**
     * Compiles C++/Arduino source code for the specified target board.
     *
     * @param code - Source code string to compile.
     * @param board - Target board specification containing the FQBN.
     * @returns Promise resolving to the filesystem path of the compilation output artifact.
     */
    compile(code: string, board: Board) {
        return this.runtime.compileCode(code, board);
    }

    /**
     * Uploads/flashes a compiled binary to the connected board.
     *
     * @param buildPath - Path to the compiled binary artifact.
     * @param board - Target board specification and serial port information.
     * @returns Promise resolving when upload completes successfully.
     */
    upload(buildPath: string, board: Board & Port) {
        return this.runtime.uploadCode(buildPath, board);
    }

    /**
     * Checks if the underlying Arduino CLI service daemon is ready and responding.
     *
     * @returns Promise resolving to true if ready, otherwise false.
     */
    isReady() {
        return this.runtime.isReady();
    }

    /**
     * Checks if the serial monitor feature is supported.
     *
     * @returns A boolean indicating if serial is supported.
     */
    isSerialSupported() {
        return this.runtime.isSerialSupported();
    }

    /**
     * Opens a serial communication connection with the target device.
     *
     * @param onData - Listener callback receiving incoming serial stream chunks.
     * @param options - Serial port connection options (baud rate, port path, etc.).
     * @returns Promise resolving when the serial port is opened.
     */
    openSerial(onData: (data: string) => void, options?: SerialOptions) {
        this.eventBus.on('serialDataReceived', onData);
        return this.runtime.openSerial(options);
    }

    /**
     * Closes the active serial communication connection.
     *
     * @returns Promise resolving when the serial port is closed.
     */
    closeSerial() {
        return this.runtime.closeSerial();
    }

    /**
     * Transmits a string message over the active serial port to the connected board.
     *
     * @param data - String data payload to transmit.
     * @returns Promise resolving when data is sent.
     */
    sendSerial(data: string) {
        return this.runtime.sendSerial(data);
    }

    /**
     * Retrieves the list of currently installed Arduino libraries.
     *
     * @returns Promise resolving to an array of installed library descriptors.
     */
    listLibraries() {
        return this.runtime.listLibraries();
    }

    /**
     * Installs an Arduino library by identifier and optional version.
     *
     * @param libraryId - Unique identifier/name of the library.
     * @param version - Optional version string to install.
     * @returns Promise resolving when installation completes.
     */
    installLibrary(libraryId: string, version?: string) {
        return this.runtime.installLibrary(libraryId, version);
    }

    /**
     * Uninstalls an Arduino library by identifier.
     *
     * @param libraryId - Unique identifier/name of the library.
     * @returns Promise resolving when uninstallation completes.
     */
    uninstallLibrary(libraryId: string) {
        return this.runtime.uninstallLibrary(libraryId);
    }

    /**
     * Checks if any installed Arduino libraries have newer versions available.
     *
     * @returns Promise resolving to true if updates exist.
     */
    areLibrariesUpgradable() {
        return this.runtime.areLibrariesUpgradable();
    }

    /**
     * Upgrades all installed Arduino libraries to their latest versions.
     *
     * @returns Promise resolving when all library upgrades complete.
     */
    upgradeAllLibraries() {
        return this.runtime.upgradeAllLibraries();
    }

    /**
     * Lists all installed core platforms/toolchains.
     *
     * @returns Promise resolving to an array of installed core platforms.
     */
    listPlatforms() {
        return this.runtime.listPlatforms();
    }

    /**
     * Installs an Arduino platform core (e.g. `arduino:avr`) or extracts the core package from an FQBN.
     *
     * @param platformOrFqbn - Platform identifier or full FQBN string.
     * @returns Promise resolving when platform installation completes.
     */
    installPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(':') !== platformOrFqbn.lastIndexOf(':')) {
            const [platformName, architecture] = platformOrFqbn.split(':');
            return this.runtime.installPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.installPlatform(platformOrFqbn);
    }

    /**
     * Uninstalls an Arduino platform core package.
     *
     * @param platformOrFqbn - Platform identifier or full FQBN string.
     * @returns Promise resolving when platform uninstallation completes.
     */
    uninstallPlatform(platformOrFqbn: string) {
        if (platformOrFqbn.indexOf(':') !== platformOrFqbn.lastIndexOf(':')) {
            const [platformName, architecture] = platformOrFqbn.split(':');
            return this.runtime.uninstallPlatform(`${platformName}:${architecture}`);
        }
        return this.runtime.uninstallPlatform(platformOrFqbn);
    }

    /**
     * Checks if any installed Arduino core platforms have newer releases available.
     *
     * @returns Promise resolving to true if updates exist.
     */
    arePlatformsUpgradable() {
        return this.runtime.arePlatformsUpgradable();
    }

    /**
     * Upgrades all installed Arduino platform cores to their latest versions.
     *
     * @returns Promise resolving when platform core upgrades complete.
     */
    upgradeAllPlatforms() {
        return this.runtime.upgradeAllPlatforms();
    }
}
