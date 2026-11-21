/**
 * @fileoverview Controller managing board/device definitions and queries for available and connected hardware.
 */

import type { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import type { Device } from '@ardublocks/devices';
import type { DeviceRuntime } from '@ardublocks/devices/frontend';
import { logger } from '@ardublocks/logging/frontend';
import type { EventBus } from './EventBus';

interface MatchingBoardInfo {
    fqbn?: string;
    name?: string;
}

interface ConnectedBoard {
    fqbn?: string;
    name?: string;
    port?: string;
    address?: string;
    matching?: MatchingBoardInfo[];
}

/**
 * Controller for managing hardware devices and their corresponding Arduino boards.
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
        _eventBus?: EventBus
    ) {
        runtime
            .listDevices()
            .then(devices =>
                devices.forEach(device => {
                    arduinoRuntime.installPlatform(device.getFQBN().split(':').slice(0, 2).join(':')).catch(e => {
                        logger.warn('Could not auto-install platform:', { error: e });
                    });
                })
            )
            .catch(e => {
                logger.warn('Could not list devices:', { error: e });
            });
    }

    /**
     * Lists devices that have their corresponding platforms installed.
     *
     * @returns A promise resolving to an array of available devices.
     */
    async listAvailableDevices() {
        const loadedDevices = await this.listDevices();
        let installedBoards: ConnectedBoard[] = [];
        try {
            installedBoards = (await this.arduinoRuntime.listInstalledDevices()) as unknown as ConnectedBoard[];
        } catch (e) {
            logger.warn('Could not list installed devices:', { error: e });
        }
        const availableDevices = loadedDevices.filter(device => installedBoards.find(board => board.fqbn === device.getFQBN() || board.name === device.getName()));

        return availableDevices;
    }

    /**
     * Lists devices that are currently connected to the system.
     *
     * @param includeUnmatched - Whether to include detected ports that do not match a catalog device.
     * @returns A promise resolving to an array of connected devices along with their board info.
     */
    async listConnectedDevices(includeUnmatched: boolean = false) {
        let connectedBoards: ConnectedBoard[] = [];
        try {
            connectedBoards = ((await this.arduinoRuntime.listBoards()) as unknown as ConnectedBoard[]) || [];
        } catch (e) {
            logger.warn('Could not list connected boards:', { error: e });
        }
        if (!Array.isArray(connectedBoards)) {
            connectedBoards = [];
        }
        const loadedDevices = await this.listDevices();
        if (includeUnmatched) {
            return connectedBoards.map(board => {
                const matchingFqbn = board?.matching?.map(m => m?.fqbn) ?? [];
                const matchingNames = board?.matching?.map(m => m?.name) ?? [];
                const device = loadedDevices.find(dev => matchingFqbn.includes(dev.getFQBN()) || matchingNames.includes(dev.getName()));
                return { device, board };
            });
        }
        return loadedDevices
            .map(device => {
                const board = connectedBoards.find(b => b?.matching?.some(m => m?.fqbn === device.getFQBN() || m?.name === device.getName()));
                return board ? { device, board } : undefined;
            })
            .filter((c): c is { device: Device; board: ConnectedBoard } => c !== undefined);
    }

    /**
     * Lists all loaded devices from the runtime.
     *
     * @returns A promise resolving to an array of all devices.
     */
    listDevices() {
        return this.runtime.listDevices();
    }

    /**
     * Retrieves a specific device by its Fully Qualified Board Name (FQBN).
     *
     * @param fqbn - The FQBN of the device to retrieve.
     * @returns A promise resolving to the requested device, or undefined if not found.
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
