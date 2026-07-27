import type { ApiMap } from '../types';
import type { Handler } from './Handler';

/**
 * Defines the base `Server` class that utilizes a {@link Handler} to manage API routes and events.
 * The `Server` class is an abstract class that provides common functionality for setting up API route handlers and emitting events, while allowing concrete implementations to define the specific transport mechanism (e.g., HTTP, IPC) through the use of different {@link Handler} implementations.
 *
 * @typeParam API - The {@link ApiMap} contract definition managed by this server.
 * @see {@link Handler} for the interface that defines the methods for handling API requests and emitting events, which must be implemented by concrete server classes.
 * @see {@link ApiMap} for the structure of the API routes and their associated request and response types that the server will handle.
 */
export abstract class Server<API extends ApiMap> {
    /**
     * Initializes the base server instance with an API map and transport handler.
     *
     * @param api - The {@link ApiMap} defining the routes and schema for this server.
     * @param handler - The {@link Handler} transport implementation.
     */
    constructor(
        private api: API,
        protected handler: Handler
    ) {}

    /**
     * Binds implementation handler callbacks to each declared route in the {@link ApiMap}.
     *
     * @param routeHandlers - Object mapping route keys to asynchronous request handler functions.
     */
    protected setupHandlers(routeHandlers: { [K in keyof API['routes']]: (payload: API['routes'][K]['req']) => Promise<API['routes'][K]['res']> }) {
        for (const routeKey in this.api.routes) {
            const route = this.api.routes[routeKey];
            this.handler.handle(
                {
                    prefix: this.api.prefix,
                    route: routeKey,
                    method: route.method
                },
                routeHandlers[routeKey]
            );
        }
    }

    /**
     * Emits a real-time event to connected clients via the transport handler.
     *
     * @param type - The event name/channel.
     * @param data - Serialized event payload string.
     */
    protected handleData(type: string, data: string): void {
        this.handler.emit(type, data);
    }

    /**
     * Stops the underlying transport handler and shuts down the server.
     *
     * @returns A promise that resolves when the server has completed shutdown.
     */
    async stop(): Promise<void> {
        await this.handler.stop();
    }
}
