import { Client } from '@/features/link/frontend/Client';
import { ArduinoApi } from '../api';
import { Method } from '@/features/link/types';
import { SerialOptions } from '@/contracts/types/ArduinoService';
import { Transport } from '@/features/link/frontend/transport';
import { Board, Port } from '../types';

export type ArduinoClientRuntime = 'web' | 'electron';

export interface ArduinoClientOptions {
    runtime?: ArduinoClientRuntime;
}

export class ArduinoClient extends Client<typeof ArduinoApi> {
    private readonly runtime: ArduinoClientRuntime;

    constructor(transport: Transport, options?: ArduinoClientOptions) {
        super(ArduinoApi, transport);
        this.runtime = options?.runtime ?? 'web';
    }
    protected readonly routes = {
        init: { method: Method.POST },
        isReady: { method: Method.GET },
        getVersion: { method: Method.GET },
        listBoards: { method: Method.GET },
        installPlatform: { method: Method.POST },
        listInstalledDevices: { method: Method.GET },
        compileCode: { method: Method.POST },
        uploadCode: { method: Method.POST },
        openSerial: { method: Method.POST },
        closeSerial: { method: Method.POST },
        sendSerial: { method: Method.POST },
        serialStatus: { method: Method.GET },
        updateBaudRate: { method: Method.POST }
    } as const;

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
        return this.call('uploadCode', { buildPath: sketchPath, board });
    }

    openSerial(_onData: (data: string) => void, options?: SerialOptions) { //TODO: handle onData callback
        return this.call('openSerial', { baudRate: options?.baudRate, serialPort: options?.serialPort });
    }

    closeSerial() {
        return this.call('closeSerial');
    }

    sendSerial(data: string) {
        return this.call('sendSerial', { data });
    }

    isSerialOpen() {
        return this.call('serialStatus');
    }

    updateBaudRate(baudRate: number) {
        return this.call('updateBaudRate', { baudRate });
    }
}
