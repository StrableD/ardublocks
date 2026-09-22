import { DeviceServer } from '@/features/devices/backend';
import { ExtensionServer } from '@/features/extensions/backend';
import { ArduinoServer } from '@/features/arduino-cli/backend';
import { LoggingServer } from '@/features/logging/backend/LoggingServer';
import { Handler } from './Handler';
import { getDefaultBackendApiUrl } from '..';

/**
 * Factory function to create instances of {@link DeviceServer}, {@link ExtensionServer}, and {@link ArduinoServer} using a provided {@link Handler} implementation.
 * This function initializes the specified servers with the given {@link Handler}, which will manage API routes and events for each server.
 * The {@link Handler} is started before returning the server instances, ensuring that they are ready to process requests and emit events once created.
 * @param handler - An instance of a class that implements the {@link Handler} interface, which will be used to manage API routes and events for the created servers.
 * @returns An object containing instances of the {@link DeviceServer}, {@link ExtensionServer}, and {@link ArduinoServer} classes, each initialized with the provided {@link Handler}. These servers will be responsible for handling API requests and emitting events related to devices, extensions, and Arduino CLI functionality, respectively.
 * @remarks This function serves as a factory for creating multiple server instances that share the same {@link Handler} implementation, allowing for consistent handling of API routes and events across different server types. The created servers will be ready to start processing requests and emitting events once the {@link Handler} is started.
 */
async function createServer(handler: Handler) {
    const servers = {
        device: new DeviceServer(handler),
        extension: new ExtensionServer(handler),
        arduino: new ArduinoServer(handler),
        logging: new LoggingServer(handler)
    };
    await handler.start();
    return servers;
}

/**
 * Factory function to create an instance of {@link HttpServer} using a provided {@link Handler} implementation.
 * @param baseUrl - The base URL for the HTTP server.
 * @returns A promise resolving to an instance of {@link HttpServer}. The created server will be initialized with the provided {@link Handler} and will be ready to start processing requests and emitting events once the {@link Handler} is started.
 * @remarks This function serves as a factory for creating an HTTP server instance that utilizes the provided {@link Handler} implementation to manage API routes and events. The created server will be ready to handle HTTP requests and emit events to connected clients once the {@link Handler} is started.
 */
export async function createHttpServer() {
    const { HttpServer } = await import('./HttpServer');
    const handler = new HttpServer(getDefaultBackendApiUrl());
    return await createServer(handler);
}

/**
 * Factory function to create an instance of {@link IpcServer} using a provided {@link Handler} implementation.
 * @param mainWindow - An optional Electron `BrowserWindow` instance that the IPC server can use for communication. If not provided, the IPC server will operate without a specific window context.
 * @returns A promise resolving to an instance of {@link IpcServer}. The created server will be initialized with the provided {@link Handler} and will be ready to start processing requests and emitting events once the {@link Handler} is started.
 * @remarks This function serves as a factory for creating an IPC server instance that utilizes the provided {@link Handler} implementation to manage API routes and events. The created server will be ready to handle IPC requests and emit events to connected clients once the {@link Handler} is started.
 */
export async function createIpcServer(mainWindow?: Electron.BrowserWindow) {
    const { IpcServer } = await import('./IpcServer');
    const handler = new IpcServer(mainWindow);
    return await createServer(handler);
}
