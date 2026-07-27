import type { ApiMap, ApiRoute } from '../types';

/**
 * Defines the `Transport` interface that abstracts the communication mechanism between the frontend and the backend.
 * The `Transport` interface allows different implementations (e.g., HTTP, IPC, WebSocket) to be used for communication without changing the client logic.
 * Implementations of the `Transport` interface must provide methods to send API requests defined in the {@link ApiMap} to the backend and handle incoming events from the backend.
 * @see {@link Client} for the base client class that utilizes a `Transport` to manage API requests and events
 */
export interface Transport {
    /**
     * Sends an API request to the backend and returns a promise that resolves to the response data.
     * @param req - An object containing the API prefix, route, method, and an optional request body.
     * @returns A promise that resolves to the response data from the backend.
     */
    request<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(req: {
        prefix: API['prefix'];
        route: RouteKey;
        method: API['routes'][RouteKey]['method'];
        body?: API['routes'][RouteKey]['req'];
    }): Promise<API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never>;

    /**
     * Registers a handler function for incoming events of a specific type from the backend.
     * @param type - The type of the event to handle.
     * @param onData - The function to call when an event of the specified type is received. The function will be passed the event data as a string.
     */
    handleEmits(type: string, onData: (data: string) => void): void;
}
