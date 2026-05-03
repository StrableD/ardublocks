import { DeviceServer } from "@/features/devices/backend";
import { HttpServer } from "./HttpServer";
import { ExtensionServer } from "@/features/extensions/backend";
import { ArduinoServer } from "@/features/arduino-cli/backend";
import { IpcServer } from "./IpcServer";
import { Handler } from "./handler";

export class ServerFactory {
    static createHttpServer(baseUrl?: string) {
        const handler = new HttpServer(baseUrl);
        return ServerFactory.createServer(handler);
    }

    static createIpcServer(mainWindow?: Electron.BrowserWindow) {
        const handler = new IpcServer(mainWindow);
        return ServerFactory.createServer(handler);
    }

    private static createServer(handler: Handler) {
        return {
            device: new DeviceServer(handler),
            extension: new ExtensionServer(handler),
            arduino: new ArduinoServer(handler),
        }
    }
}