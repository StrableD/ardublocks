import type { ApiMap } from '../types';

/**
 * Defines the interface for a `Handler`, which is responsible for processing incoming API requests and emitting events back to the client.
 * The `Handler` interface abstracts the underlying communication mechanism, allowing for different implementations (e.g., HTTP, IPC, WebSocket) to be used without changing the server logic.
 * Implementations of the `Handler` interface must provide methods to handle API requests based on the defined {@link ApiMap}, emit events to clients, and manage the lifecycle of the server ({@link start}/{@link stop}).
 * @see {@link Server} for the base server class that utilizes a `Handler` to manage API routes and events
 */
export interface Handler {
    /**
     * Emits an event to the client.
     * This method is used as a communication channel for sending events from the server to the client.
     * @param type - The type of the event.
     * @param data - The data associated with the event.
     */
    emit(type: string, data: string): void;

    /**
     * Sets up a handler for a specific API route.
     * The handler function will be called whenever a request matching the specified API prefix, route, and method is received.
     * The handler function should return a promise that resolves to the response data.
     * 
     * @typeParam API - The {@link ApiMap} contract definition.
     * @typeParam RouteKey - The specific route key within the API.
     * @param req - An object containing the API prefix, route, and method, along with an optional request body.
     * @param handler - A function that processes the request and returns a promise that resolves to the response.
     */
    handle<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(
        req: {
            prefix: API['prefix'];
            route: RouteKey;
            method: API['routes'][RouteKey]['method'];
        },
        handler: (req: API['routes'][RouteKey]['req']) => Promise<API['routes'][RouteKey]['res']>
    ): void;

    /**
     * Starts the transport mechanism for the handler, allowing it to begin processing incoming requests and emitting events.
     *
     * @returns A promise that resolves when the handler has started listening.
     */
    start(): Promise<void>;

    /**
     * Stops the transport mechanism for the handler, preventing it from processing further requests and emitting events.
     *
     * @returns A promise that resolves when the handler has stopped and released resources.
     */
    stop(): Promise<void>;
}
