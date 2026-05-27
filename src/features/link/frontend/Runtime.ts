import { ApiMap } from "../types";
import { Client } from "./Client";

export abstract class Runtime{
    protected abstract client: Client<ApiMap>

    abstract init(options: RuntimeOptions): Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface RuntimeOptions {} 