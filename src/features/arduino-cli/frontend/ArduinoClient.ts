import { Client } from '@/features/link/frontend/Client';
import { ArduinoApi } from '../api';
import { SerialOptions } from '@/contracts/types/ArduinoService';
import { Transport } from '@/features/link/frontend/Transport';
import { Board, Port } from '../types';

/** Represents the runtime environment for the Arduino client. */
export type ArduinoClientRuntime = 'web' | 'electron';

/**
 * The options for the {@link ArduinoClient} constructor, allowing configuration of the runtime environment.
 */
export interface ArduinoClientOptions {
    /** The runtime the client should use. */
    runtime?: ArduinoClientRuntime;
}

/**
 * The `ArduinoClient` class provides methods to interact with the Arduino CLI via the {@link ArduinoServer}.
 * It extends the generic {@link Client|`Client`} class, utilizing the defined {@link ArduinoApi} routes for communication with the backend service.
 * The behaviour might differ based on the runtime environment (web or electron), especially for serial communication, device detection and code upload.
 */
export class ArduinoClient extends Client<typeof ArduinoApi> {
    private readonly runtime: ArduinoClientRuntime;

    constructor(transport: Transport, options?: ArduinoClientOptions) {
        super(ArduinoApi, transport);
        this.runtime = options?.runtime ?? 'web';
    }

    init(options?: SerialOptions) {
        const serialOptions =
            this.runtime === 'electron'
                ? {
                      baudRate: options?.baudRate,
                      serialPort: options?.serialPort
                  }
                : undefined;
        return this.call('init', serialOptions);
    }

    isReady() {
        return this.call('isReady');
    }

    getVersion() {
        return this.call('getVersion');
    }

    listBoards() {
        return this.call('listBoards');
    }

    installPlatform(platform: string) {
        return this.call('installPlatform', { platform });
    }

    listInstalledDevices() {
        return this.call('listInstalledDevices');
    }

    compileCode(code: string, board: Board) {
        return this.call('compileCode', { code, board });
    }

    uploadCode(sketchPath: string, board: Board & Port) {
        //TODO: Use the WebSerial and WebUSB for web part (get the appropriate file/code and use a customized upload method)
        return this.call('uploadCode', { buildPath: sketchPath, board });
    }

    openSerial(_onData: (data: string) => void, options?: SerialOptions) {
        //TODO: handle onData callback
        //TODO: Use WebSerial for communication on web
        return this.call('openSerial', { baudRate: options?.baudRate, serialPort: options?.serialPort });
    }

    closeSerial() {
        //TODO: Use WebSerial for communication on web
        return this.call('closeSerial');
    }

    sendSerial(data: string) {
        //TODO: Use WebSerial for communication on web
        return this.call('sendSerial', { data });
    }

    isSerialOpen() {
        //TODO: Use WebSerial for communication on web
        return this.call('serialStatus');
    }

    updateBaudRate(baudRate: number) {
        //TODO: Use WebSerial for communication on web
        return this.call('updateBaudRate', { baudRate });
    }
}
