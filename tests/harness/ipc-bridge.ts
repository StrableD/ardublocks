import { objectNames, setTransport } from '@wailsio/runtime';

/**
 * Interface representing a recorded IPC call.
 */
export interface RecordedCall {
    callId: string;
    methodId: number;
    args: unknown[];
    timestamp: number;
    result?: unknown;
    error?: unknown;
}

/**
 * Handler function type for IPC methods.
 */
export type MethodHandler = (...args: unknown[]) => Promise<unknown> | unknown;

interface WailsWindow extends Window {
    wails?: {
        Events: {
            On: (eventName: string, callback: (event: { name: string; data: unknown }) => void) => () => void;
            Emit: (eventName: string, data: unknown) => void;
            Off: (eventName: string, callback?: (data: unknown) => void) => void;
        };
        invokeAsync?: (id: string, payload: string) => void;
    };
    _wailsAndroidCallback?: (id: string, response: string) => void;
}

/**
 * Mock Wails IPC Bridge simulating the Wails v3 runtime transport and event system.
 */
export class MockWailsIPCBridge {
    private handlers: Map<number, MethodHandler> = new Map();
    private callHistory: RecordedCall[] = [];
    private eventListeners: Map<string, Array<(data: unknown) => void>> = new Map();
    private errorInjections: Map<number, Error> = new Map();
    private latencyMs: number = 0;

    constructor() {
        this.setupWindowEnvironment();
        this.installTransport();
    }

    /**
     * Installs global window and window.wails objects if running in Node/jsdom.
     */
    private setupWindowEnvironment(): void {
        if (typeof globalThis.window === 'undefined') {
            (globalThis as unknown as { window: unknown }).window = {};
        }
        const win = globalThis.window as WailsWindow;
        win.wails = {
            Events: {
                On: (eventName: string, callback: (event: { name: string; data: unknown }) => void) => {
                    const wrapper = (data: unknown) => callback({ name: eventName, data });
                    this.on(eventName, wrapper);
                    return () => this.off(eventName, wrapper);
                },
                Emit: (eventName: string, data: unknown) => {
                    this.emit(eventName, data);
                },
                Off: (eventName: string, callback?: (data: unknown) => void) => {
                    this.off(eventName, callback);
                }
            },
            invokeAsync: (id: string, payload: string) => {
                // For Android bridge emulation if used
                const req = JSON.parse(payload) as { method: number; args?: unknown[] };
                this.dispatchCall(req.method, req.args ?? []).then(
                    result => {
                        if (win._wailsAndroidCallback) {
                            win._wailsAndroidCallback(id, JSON.stringify({ ok: true, data: result }));
                        }
                    },
                    (err: Error) => {
                        if (win._wailsAndroidCallback) {
                            win._wailsAndroidCallback(id, JSON.stringify({ ok: false, error: err.message }));
                        }
                    }
                );
            }
        };
    }

    /**
     * Installs custom transport into @wailsio/runtime.
     */
    private installTransport(): void {
        setTransport({
            call: async (objectID: number, method: number, _windowName: string, args: unknown) => {
                if (objectID === objectNames.Call) {
                    const argsRecord = args as { methodID?: number; args?: unknown[] } | undefined;
                    const methodId = argsRecord?.methodID ?? method;
                    const methodArgs = Array.isArray(args)
                        ? args
                        : argsRecord && typeof argsRecord === 'object' && 'args' in argsRecord && Array.isArray(argsRecord.args)
                          ? argsRecord.args
                          : args !== null && args !== undefined
                            ? [args]
                            : [];
                    return await this.handleCall(methodId, methodArgs);
                }

                if (objectID === objectNames.CancelCall) {
                    return;
                }

                throw new Error(`Unsupported Wails object ID: ${objectID}`);
            }
        });
    }

    public async handleCall(methodId: number, methodArgs: unknown[]): Promise<unknown> {
        if (this.latencyMs > 0) {
            await new Promise(resolve => setTimeout(resolve, this.latencyMs));
        }

        const callId = `call-${Math.random().toString(36).slice(2)}`;
        const record: RecordedCall = {
            callId,
            methodId,
            args: methodArgs,
            timestamp: Date.now()
        };

        try {
            const result = await this.dispatchCall(methodId, methodArgs);
            record.result = result;
            this.callHistory.push(record);
            return result;
        } catch (err: unknown) {
            record.error = err;
            this.callHistory.push(record);
            throw err;
        }
    }

    /**
     * Dispatches a method ID to its registered handler.
     */
    private async dispatchCall(methodId: number, args: unknown[]): Promise<unknown> {
        // Check for injected faults
        const injectedError = this.errorInjections.get(methodId);
        if (injectedError) {
            throw injectedError;
        }

        const handler = this.handlers.get(methodId);
        if (!handler) {
            throw new Error(`No IPC handler registered for method ID: ${methodId}`);
        }

        return await handler(...args);
    }

    /**
     * Registers a method handler for a specific numeric method ID.
     */
    public registerMethod(methodId: number, handler: MethodHandler): void {
        this.handlers.set(methodId, handler);
    }

    /**
     * Injects an error for a specific method ID (for testing fault recovery).
     */
    public injectError(methodId: number, error: Error): void {
        this.errorInjections.set(methodId, error);
    }

    /**
     * Clears error injection for a method ID.
     */
    public clearInjectedError(methodId: number): void {
        this.errorInjections.delete(methodId);
    }

    /**
     * Sets simulated IPC latency in milliseconds.
     */
    public setLatency(ms: number): void {
        this.latencyMs = ms;
    }

    /**
     * Emits a Wails event to all registered listeners.
     */
    public emit(eventName: string, data: unknown): void {
        const listeners = this.eventListeners.get(eventName);
        if (listeners) {
            for (const listener of [...listeners]) {
                try {
                    listener(data);
                } catch (err) {
                    // biome-ignore lint/suspicious/noConsole: Test IPC harness error logger
                    console.error(`Error in event listener for "${eventName}":`, err);
                }
            }
        }
    }

    /**
     * Subscribes to a Wails event.
     */
    public on(eventName: string, callback: (data: unknown) => void): void {
        const list = this.eventListeners.get(eventName) ?? [];
        list.push(callback);
        this.eventListeners.set(eventName, list);
    }

    /**
     * Unsubscribes from a Wails event.
     */
    public off(eventName: string, callback?: (data: unknown) => void): void {
        if (!callback) {
            this.eventListeners.delete(eventName);
            return;
        }
        const listeners = this.eventListeners.get(eventName);
        if (listeners) {
            this.eventListeners.set(
                eventName,
                listeners.filter(cb => cb !== callback)
            );
        }
    }

    /**
     * Retrieves all recorded IPC calls.
     */
    public getHistory(): RecordedCall[] {
        return [...this.callHistory];
    }

    /**
     * Finds calls matching a specific method ID.
     */
    public getCallsForMethod(methodId: number): RecordedCall[] {
        return this.callHistory.filter(call => call.methodId === methodId);
    }

    /**
     * Clears recorded call history.
     */
    public clearHistory(): void {
        this.callHistory = [];
    }

    /**
     * Resets the bridge state.
     */
    public reset(): void {
        this.handlers.clear();
        this.callHistory = [];
        this.eventListeners.clear();
        this.errorInjections.clear();
        this.latencyMs = 0;
        this.setupWindowEnvironment();
        this.installTransport();
    }
}
