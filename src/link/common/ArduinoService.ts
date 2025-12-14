import EventEmitter from 'events';

abstract class ArduinoService extends EventEmitter {
  options!: SerialOptions;

  abstract init(options: SerialOptions): Promise<void>;

  abstract getVersion(): Promise<string>;

  abstract listBoards(): Promise<BoardInfo[]>;

  abstract compileCode(code: string, board: string): Promise<Buffer>;

  abstract uploadCode(code: string): Promise<void>;

  abstract openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void>;

  abstract closeSerial(): Promise<void>;

  abstract sendSerial(data: string): Promise<void>;

  abstract isSerialOpen(): boolean;

  abstract updateBaudRate(baudRate: number): Promise<void>;
}

interface SerialOptions {
  port: string;
  baudRate: number;
}

interface BoardInfo {
  port: string | undefined;
  protocol: string | undefined;
  matching: { name: string; fqbn: string }[];
}

export default ArduinoService;

export type { SerialOptions, BoardInfo };