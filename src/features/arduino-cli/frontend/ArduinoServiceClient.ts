import { BoardInfo, SerialOptions } from '@/contracts/types/ArduinoService';
import EventEmitter from 'events';
import { Board, Port } from '../types';

/**
 * Frontend interface for Arduino services.
 * This is implemented by different backends (IPC for Electron, HTTP for Web).
 */
export abstract class ArduinoServiceClient extends EventEmitter {
    protected lastRequestId: string | undefined;

    getLastRequestId(): string | undefined {
        return this.lastRequestId;
    }

    /**
     * Initializes the Arduino service.
     * @param options - Optional {@link SerialOptions|serial connection options} to use when initializing the service.
     * @returns A {@link Promise} that resolves when initialization is complete.
     * @virtual
     */
    abstract init(options?: SerialOptions): Promise<void>;

    /**
     * Checks if the Arduino service is ready for use.
     * @returns A {@link Promise} that resolves to `true` if the service is ready, or `false` if it is not.
     * @virtual
     */
    abstract isReady(): Promise<boolean>;

    /**
     * Gets the version of the Arduino CLI.
     * @returns A {@link Promise} that resolves to the version string.
     * @virtual
     */
    abstract getVersion(): Promise<string>;

    /**
     * Lists the connected Arduino boards.
     * @returns A {@link Promise} that resolves to an array of connected board information.
     * @virtual
     */
    abstract listBoards(): Promise<BoardInfo[]>;

    /**
     * Installs the specified platform by its ID.
     * @param platform_id - The ID of the platform to install.
     * @returns A {@link Promise} that resolves when the platform is installed.
     * @virtual
     */
    abstract installPlatform(platform_id: string): Promise<void>;

    /**
     * Lists the installed devices.
     * @returns A {@link Promise} that resolves to an array of installed board information.
     * @virtual
     */
    abstract listInstalledDevices(): Promise<Board[]>;

    /**
     * Compiles the given Arduino code for the specified board.
     * @returns A {@link Promise} that resolves to the compiled code.
     * @virtual
     */
    abstract compileCode(code: string, board: Board): Promise<string>;

    /**
     * Uploads the compiled code to the specified Arduino board.
     * @returns A {@link Promise} that resolves when the code is uploaded.
     * @virtual
     */
    abstract uploadCode(buildPath: string, board: Board & Port): Promise<void>;

    /**
     * Opens a serial connection to the specified Arduino board.
     * @returns A {@link Promise} that resolves when the connection is open.
     * @virtual
     */
    abstract openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void>;

    /**
     * Closes the currently open serial connection to the Arduino board.
     * @returns A {@link Promise} that resolves when the connection is closed.
     * @virtual
     */
    abstract closeSerial(): Promise<void>;

    /**
     * Sends data over the currently open serial connection to the Arduino board.
     * @returns A {@link Promise} that resolves when the data is sent.
     * @virtual
     */
    abstract sendSerial(data: string): Promise<void>;

    /**
     * Checks if the serial connection to the Arduino board is currently open.
     * @returns A {@link Promise} that resolves to `true` if the connection is open, or `false` if it is not.
     * @virtual
     */
    abstract isSerialOpen(): Promise<boolean>;

    /**
     * Updates the baud rate for the currently open serial connection.
     * @returns A {@link Promise} that resolves when the baud rate is updated.
     * @virtual
     */
    abstract updateBaudRate(baudRate: number): Promise<void>;
}
