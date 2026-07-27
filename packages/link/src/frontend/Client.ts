import type { ApiMap, ApiRoute } from '../types';
import type { Transport } from './Transport';

/**
 * Defines the base `Client` class that utilizes a {@link Transport} to make API requests.
 * The `Client` class is an abstract class that provides a common method for making API calls, while allowing concrete implementations to define the specific transport mechanism (e.g., HTTP, IPC) through the use of different {@link Transport} implementations.
 * @see {@link Transport} for the interface that defines the methods for making API requests and handling responses, which must be implemented by concrete client classes.
 * @see {@link ApiMap} for the structure of the API routes and their associated request and response types that the client will interact with.
 */
export abstract class Client<API extends ApiMap> {
    constructor(
        private api: API,
        protected transport: Transport
    ) {}

    /**
     * Makes an API call to the specified route with the given request body.
     * @param route - The API route to call.
     * @param req - The request body for the API call.
     * @returns A promise resolving to the API response.
     */
    protected call<RouteKey extends keyof ApiMap['routes'], Route extends API['routes'][RouteKey]>(
        route: RouteKey,
        req?: Route extends ApiRoute<infer Req, unknown> ? Req : never
    ): Promise<Route extends ApiRoute<unknown, infer Res> ? Res : never> {
        return this.transport.request({
            prefix: this.api.prefix,
            route,
            method: this.api.routes[route].method,
            body: req
        });
    }

    /**
     * Registers a handler for incoming events of a specific type from the backend.
     * @param type - The type of the event to handle.
     * @param onData - The function to call when an event of the specified type is received. The function will be passed the event data as a string.
     */
    protected handleEmits(type: string, onData: (data: string) => void) {
        this.transport.handleEmits(type, data => {
            onData(data);
        });
    }
}
