import EventEmitter from 'events';
/**
 * Board information from the backend
 */
export interface Board {
    name?: string;
    fqbn?: string;
}

/**
 * Port information from the backend
 */
export interface Port {
    address?: string;
    label?: string;
    protocol?: string;
    protocol_label?: string;
}

/**
 * Options for serial communication.
 */
export interface SerialOptions {
    serialPort: string;
    baudRate: number;
}

/**
 * The information about a connected Arduino board.
 */
export interface BoardInfo {
    port: string | undefined;
    hardware_id: string | undefined;
    protocol: string | undefined;
    properties: Record<string, string> | undefined;
    matching: { name: string; fqbn: string }[];
}

/**
 * Frontend interface for Arduino services.
 * This is implemented by different backends (IPC for Electron, HTTP for Web).
 */
export abstract class ArduinoServiceClient extends EventEmitter {
    /**
     * Initializes the Arduino service.
     */
    abstract init(options?: SerialOptions): Promise<void>;

    /**
     * Checks if the Arduino service is ready for use.
     */
    abstract isReady(): Promise<boolean>;

    /**
     * Gets the version of the Arduino CLI.
     */
    abstract getVersion(): Promise<string>;

    /**
     * Lists the connected Arduino boards.
     */
    abstract listBoards(): Promise<BoardInfo[]>;

    /**
     * Compiles the given Arduino code for the specified board.
     */
    abstract compileCode(code: string, board: Board): Promise<string>;

    /**
     * Uploads the compiled code to the specified Arduino board.
     */
    abstract uploadCode(buildPath: string, board: Board & Port): Promise<void>;

    /**
     * Opens a serial connection to the specified Arduino board.
     */
    abstract openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void>;

    /**
     * Closes the currently open serial connection to the Arduino board.
     */
    abstract closeSerial(): Promise<void>;

    /**
     * Sends data over the currently open serial connection to the Arduino board.
     */
    abstract sendSerial(data: string): Promise<void>;

    /**
     * Checks if the serial connection to the Arduino board is currently open.
     */
    abstract isSerialOpen(): Promise<boolean>;

    /**
     * Updates the baud rate for the currently open serial connection.
     */
    abstract updateBaudRate(baudRate: number): Promise<void>;
}
