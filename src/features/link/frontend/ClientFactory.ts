import { DeviceClient } from "@/features/devices/frontend";
import { HttpClient } from "./HttpClient";
import { ExtensionClient } from "@/features/extensions/frontend/ExtensionClient";
import { IpcClient } from "./IpcClient";
import { ArduinoClient } from "@/features/arduino-cli";

export class ClientFactory {
    static createHttpClients(baseUrl?: string) {
        const transport = new HttpClient(baseUrl);
        return {
            device: new DeviceClient(transport),
            extension: new ExtensionClient(transport),
            arduino: new ArduinoClient(transport)
        }
    }

    static createIpcClients() {
        const transport = new IpcClient();
        return {
            device: new DeviceClient(transport),
            extension: new ExtensionClient(transport),
            arduino: new ArduinoClient(transport)
        }
    }
}