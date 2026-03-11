/**
 * Options for serial communication.
 * @interface SerialOptions
 * @property {string} serialPort - The serial port to use for communication.
 * @property {number} baudRate - The baud rate for the serial communication.
 */
interface SerialOptions {
    serialPort: string;
    baudRate: number;
}

/**
 * The information about a connected Arduino board.
 * @interface BoardInfo
 * @property {string | undefined} port - The port of the board.
 * @property {string | undefined} hardware_id - The hardware ID of the board.
 * @property {string | undefined} protocol - The protocol used by the board.
 * @property {Record<string, string> | undefined} properties - Additional properties of the board.
 * @property {{ name: string; fqbn: string }[]} matching - An array of matching board definitions with their FQBNs.
 */
interface BoardInfo {
    port: string | undefined;
    hardware_id: string | undefined;
    protocol: string | undefined;
    properties: Record<string, string> | undefined;
    matching: { name: string; fqbn: string }[];
}

export { SerialOptions, BoardInfo };