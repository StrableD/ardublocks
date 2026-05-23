import { DeviceClient } from "@/features/devices/frontend";
import { ExtensionClient } from "@/features/extensions/frontend/ExtensionClient";
import { ArduinoClient } from "@/features/arduino-cli/frontend";
import { HttpClient } from "./HttpClient";

export class ClientFactory {
    static async createHttpClients(baseUrl?: string) {
        const transport = new HttpClient(baseUrl);
        return {
            device: new DeviceClient(transport),
            extension: new ExtensionClient(transport),
            arduino: new ArduinoClient(transport, { runtime: 'web' })
        }
    }

    static async createIpcClients() {
        const { IpcClient } = await import("./IpcClient");
        const transport = new IpcClient();
        return {
            device: new DeviceClient(transport),
            extension: new ExtensionClient(transport),
            arduino: new ArduinoClient(transport, { runtime: 'electron' })
        }
    }
}