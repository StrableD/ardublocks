import { ApiMap } from "../types";
import { Client } from "./Client";

export abstract class Runtime{
    protected abstract client: Client<ApiMap>

    abstract init(options: RuntimeOptions): Promise<void>;
}

export interface RuntimeOptions {} 