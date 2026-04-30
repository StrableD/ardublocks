import { Client } from '@/features/link/frontend/Client';
import { ArduinoApi } from '../api';
import { Method } from '@/features/link/types';
import { BoardInfo, SerialOptions } from '@/contracts/types/ArduinoService';
import { Board } from '../backend/ArduinoService';

export class ArduinoClient extends Client<ArduinoApi> {
    protected featurePrefix: string = 'arduino';

    init(options?: SerialOptions) {
        return this.call<'init'>(
            {
                name: 'init',
                method: Method.POST
            },
            options
        );
    }

    isReady() {
        return this.call<'isReady'>({
            name: 'isReady',
            method: Method.GET
        });
    }

    getVersion() {
        return this.call<'getVersion'>({
            name: 'getVersion',
            method: Method.GET
        });
    }

    listBoards() {
        return this.call<'listBoards'>({
            name: 'listBoards',
            method: Method.GET
        });
    }

    installPlatform(platform_id: string) {
        return this.call<'installPlatform'>(
            {
                name: 'installPlatform',
                method: Method.POST
            },
            { platform_id }
        );
    }

    listInstalledDevices() {
        return this.call<'listInstalledDevices'>({
            name: 'listInstalledDevices',
            method: Method.GET
        });
    }

    compileCode(code: string, board: Board) {
        return this.call<'compileCode'>(
            {
                name: 'compileCode',
                method: Method.POST
            },
            { code, board }
        );
    }

    uploadCode(sketchPath: string, board: Board) {
        return this.call<'uploadCode'>(
            {
                name: 'uploadCode',
                method: Method.POST
            },
            { buildPath: sketchPath, board }
        );
    }

    openSerial(onData: (data: string) => void, options?: SerialOptions) {
        return this.call<'openSerial'>(
            {
                name: 'openSerial',
                method: Method.POST
            },
            { baudRate: options?.baudRate, serialPort: options?.serialPort }
        );
    }

    closeSerial() {
        return this.call<'closeSerial'>(
            {
                name: 'closeSerial',
                method: Method.POST
            }
        );
    }

    sendSerial(data: string) {
        return this.call<'sendSerial'>(
            {
                name: 'sendSerial',
                method: Method.POST
            },
            { data }
        );
    }

    isSerialOpen() {
        return this.call<'isSerialOpen'>({
            name: 'isSerialOpen',
            method: Method.GET
        });
    }

    updateBaudRate(baudRate: number) {
        return this.call<'updateBaudRate'>(
            {
                name: 'updateBaudRate',
                method: Method.POST
            },
            { baudRate }
        );
    }
}
