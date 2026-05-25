import { Transport } from "@/features/link/frontend";
import { Runtime } from "@/features/link/frontend/Runtime";
import { ArduinoClient, ArduinoClientOptions } from "./ArduinoClient";

export class ArduinoRuntime extends Runtime{
    protected client: ArduinoClient;
    constructor(transport: Transport, options?: ArduinoClientOptions) {
        super();
        this.client = new ArduinoClient(transport, options);
    }
}