import { ApiMap } from "../types";
import { Client } from "./Client";

/**
 * Defines the abstract `Runtime` class that serves as a base for the interaction of the frontend with the backend functionalities.
 * This class encapsulates a {@link Client} instance and provides an abstract method {@link init} for initializing the runtime with specific options.
 * The specific implementations of this class will define their own methods for interaction with their respective backends.
 */
export abstract class Runtime{
    protected abstract client: Client<ApiMap>
     
    /**
     * Initializes the runtime with the provided options. 
     * This can for example involve initializing the {@link Client} instance or setting up necessary registries and configurations for the runtime.
     * @param options - The {@link options|RuntimeOptions} for initializing the runtime, which can include configurations specific to the implementation of the runtime.
     */
    abstract init(options: RuntimeOptions): Promise<void>;
}

/**
 * Defines the options for initializing the `Runtime`. 
 * This interface should be extended by specific implementations of the {@link Runtime} to include any necessary configuration options required for their initialization and operation.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface RuntimeOptions {} 