/**
 * Options for serial communication.
 */
interface SerialOptions {
    /** The serial port to use for communication. */
    serialPort?: string;
    /** The baud rate for the serial communication. */
    baudRate?: number;
}

/**
 * The information about a connected Arduino board.
 */
interface BoardInfo {
    /** The port of the board. */
    port: string | undefined;
    /** The hardware ID of the board. */
    hardware_id: string | undefined;
    /** The protocol used by the board. */
    protocol: string | undefined;
    /** Additional properties of the board. */
    properties: Record<string, string> | undefined;
    /** An array of matching board definitions with their FQBNs. */
    matching: { name: string; fqbn: string }[];
}

export { SerialOptions, BoardInfo };