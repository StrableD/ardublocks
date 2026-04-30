import { ExtensionServer } from '@/features/extensions';
import { BackendEvent, CompileRequest, InitRequest, OpenSerialRequest, SendSerialRequest, UpdateBaudRateRequest, UploadRequest } from '../../arduino-cli/types';
import { DeviceServer } from '@/features/devices/backend';
import { ArduinoServer } from '@/features/arduino-cli/backend';
import logger from '@/features/logging';
import { ErrorInfo, Method, Route } from '../types';



type Routes = {
    [key: string]: Route[];
};


export abstract class Server {
    abstract start(...options: any[]): Promise<void>;
    abstract stop(): Promise<void>;
    protected abstract handleBackendEvent(event: BackendEvent): void;
    protected arduinoServer = ArduinoServer.getInstance();
    protected deviceServer = DeviceServer.getInstance();
    protected extensionServer = ExtensionServer.getInstance();

    protected Routes: Routes = {
        errors: [{
            name: 'report',
            method: Method.POST,
            handler: async (errorInfo: ErrorInfo) => {
                logger.error('Frontend error reported', errorInfo);
            }
        }],
        arduino: [
            {
                method: Method.POST,
                name: 'init',
                handler: async (request: InitRequest) => {
                    await this.arduinoServer.init(request.serialPort, request.baudRate);
                }
            },
            {
                method: Method.GET,
                name: 'ready',
                handler: async () => {
                    return await this.arduinoServer.ready();
                }
            },
            {
                method: Method.GET,
                name: 'version',
                handler: async () => {
                    return await this.arduinoServer.version();
                }
            },
            {
                name: 'list-boards',
                method: Method.GET,
                handler: async () => {
                    return await this.arduinoServer.listBoards();
                }
            },
            {
                name: 'list-installed-boards',
                method: Method.GET,
                handler: async () => {
                    return await this.arduinoServer.listInstalledBoards();
                }
            },
            {
                name: 'intall-platform',
                method: Method.POST,
                handler: async (platformId: string) => {
                    await this.arduinoServer.installPlatform(platformId);
                }
            },
            {
                name: 'compile',
                method: Method.POST,
                handler: async ({ code, board }: CompileRequest) => {
                    return await this.arduinoServer.compile(code, board);
                }
            },
            {
                name: 'upload',
                method: Method.POST,
                handler: async ({ buildPath, board }: UploadRequest) => {
                    await this.arduinoServer.upload(buildPath, board);
                }
            },
            {
                name: 'open-serial',
                method: Method.POST,
                handler: async ({ serialPort, baudRate }: OpenSerialRequest) => {
                    await this.arduinoServer.serialOpen(
                        data => {
                            this.handleBackendEvent({ type: 'serial-data', data });
                        }, //TODO: How do I do that???
                        serialPort && baudRate ? { serialPort, baudRate } : undefined);
                }
            },
            {
                name: 'close-serial',
                method: Method.POST,
                handler: async () => {
                    await this.arduinoServer.serialClose();
                }
            },
            {
                name: 'serial-status',
                method: Method.GET,
                handler: async () => {
                    return await this.arduinoServer.isSerialOpen();
                }
            },
            {
                name: 'serial-send',
                method: Method.POST,
                handler: async ({data}: SendSerialRequest) => {
                    await this.arduinoServer.sendSerial(data);
                }
            },
            {
                name: 'update-baudrate',
                method: Method.POST,
                handler: async ({baudRate}: UpdateBaudRateRequest) => {
                    await this.arduinoServer.updateBaudRate(baudRate);
                }
            }
        ],
        device: [
            {
                method: Method.GET,
                name: 'list',
                handler: async () => {
                    return await this.deviceServer.getLoadedDevices();
                }
            },
            {
                method: Method.GET,
                name: 'by-fqbn',
                arguments: ['fqbn'],
                handler: async (request: { fqbn: string }) => {
                    return await this.deviceServer.getDeviceByFQBN(request.fqbn);
                }
            }
        ],
        extension: [
            {
                method: Method.GET,
                name: 'list',
                handler: async () => {
                    return await this.extensionServer.getLoadedExtensions();
                }
            },
            {
                method: Method.POST,
                name: 'reload',
                handler: async () => {
                    await this.extensionServer.reloadExtensions();
                }
            }
        ]
    };
}
