import { DeviceServer } from "@/features/devices/backend";
import { ExtensionServer } from "@/features/extensions/backend";
import { ArduinoServer } from "@/features/arduino-cli/backend";
import { Handler } from "./handler";

export class ServerFactory {
    static async createHttpServer(baseUrl?: string) {
        const { HttpServer } = await import('./HttpServer');
        const handler = new HttpServer(baseUrl);
        return await ServerFactory.createServer(handler);
    }

    static async createIpcServer(mainWindow?: Electron.BrowserWindow) {
        const { IpcServer } = await import('./IpcServer');
        const handler = new IpcServer(mainWindow);
        return await ServerFactory.createServer(handler);
    }

    private static async createServer(handler: Handler) {
        const servers = {
            device: new DeviceServer(handler),
            extension: new ExtensionServer(handler),
            arduino: new ArduinoServer(handler),
        };
        await handler.start();
        return servers;
    }
}