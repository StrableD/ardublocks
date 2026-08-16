import { ApiMap } from '../types';
import { Handler } from './Handler';

/**
 * Defines the base `Server` class that utilizes a {@link Handler} to manage API routes and events. 
 * The `Server` class is an abstract class that provides common functionality for setting up API route handlers and emitting events, while allowing concrete implementations to define the specific transport mechanism (e.g., HTTP, IPC) through the use of different {@link Handler} implementations.
 * @see {@link Handler} for the interface that defines the methods for handling API requests and emitting events, which must be implemented by concrete server classes.
 * @see {@link ApiMap} for the structure of the API routes and their associated request and response types that the server will handle.
 */
export abstract class Server<API extends ApiMap> {
    constructor(
        private api: API,
        protected handler: Handler
    ) {}

    /**
     * Sets up handlers for the defined API routes.
     * @param routeHandlers - An object mapping route keys to handler functions.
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
     * Emits data to the client using the configured handler.
     * @param type - The type of event to emit.
     * @param data - The data payload for the event.
     */
    protected handleData(type: string, data: string): void {
        this.handler.emit(type, data);
    }

    /**
     * Stops the server and its underlying handler.
     * @returns A promise that resolves when the server is stopped.
     */
    async stop(): Promise<void> {
        await this.handler.stop();
    }
}
