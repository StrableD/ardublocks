import { Runtime } from "@/features/link/frontend/Runtime";
import { Transport } from "@/features/link/frontend";
import { DeviceClient } from "./DeviceClient";

export class DeviceRuntime extends Runtime {
    protected client: DeviceClient;    

    constructor(transport: Transport) {
        super();
        this.client = new DeviceClient(transport);
    }
}