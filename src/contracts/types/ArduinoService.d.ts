/**
 * Options for configuring serial communication with an Arduino board or device.
 */
interface SerialOptions {
    /** The serial port identifier or path (e.g. `/dev/ttyUSB0` or `COM3`) to use for communication. */
    serialPort?: string;
    /** The baud rate for serial communication (e.g. 9600, 115200). */
    baudRate?: number;
}

/**
 * Detailed information about a detected or connected Arduino board.
 */
interface BoardInfo {
    /** The serial/USB port identifier where the board is connected, or undefined if not attached to a port. */
    port: string | undefined;
    /** The hardware identifier (e.g., USB VID/PID or serial number) of the board. */
    hardware_id: string | undefined;
    /** The communication protocol used by the board (e.g., "serial"). */
    protocol: string | undefined;
    /** Additional hardware and driver properties reported by the discovery daemon. */
    properties: Record<string, string> | undefined;
    /** An array of matching board definitions with their human-readable name and Fully Qualified Board Name (FQBN). */
    matching: { name: string; fqbn: string }[];
}

export { SerialOptions, BoardInfo };