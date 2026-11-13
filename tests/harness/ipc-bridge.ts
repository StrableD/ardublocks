import { setTransport, objectNames, Call } from '@wailsio/runtime';

/**
 * Interface representing a recorded IPC call.
 */
export interface RecordedCall {
    callId: string;
    methodId: number;
    args: any[];
    timestamp: number;
    result?: any;
    error?: any;
}

/**
 * Handler function type for IPC methods.
 */
export type MethodHandler = (...args: any[]) => Promise<any> | any;

/**
 * Mock Wails IPC Bridge simulating the Wails v3 runtime transport and event system.
 */
export class MockWailsIPCBridge {
    private handlers: Map<number, MethodHandler> = new Map();
    private callHistory: RecordedCall[] = [];
    private eventListeners: Map<string, Array<(data: any) => void>> = new Map();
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
            (globalThis as any).window = {};
        }

        const self = this;
        (globalThis.window as any).wails = {
            Events: {
                On: (eventName: string, callback: (event: { name: string; data: any }) => void) => {
                    const wrapper = (data: any) => callback({ name: eventName, data });
                    self.on(eventName, wrapper);
                    return () => self.off(eventName, wrapper);
                },
                Emit: (eventName: string, data: any) => {
                    self.emit(eventName, data);
                },
                Off: (eventName: string, callback?: (data: any) => void) => {
                    self.off(eventName, callback);
                }
            },
            invokeAsync: (id: string, payload: string) => {
                // For Android bridge emulation if used
                const req = JSON.parse(payload);
                self.dispatchCall(req.method, req.args ?? []).then(
                    result => {
                        if ((globalThis.window as any)._wailsAndroidCallback) {
                            (globalThis.window as any)._wailsAndroidCallback(id, JSON.stringify({ ok: true, data: result }));
                        }
                    },
                    err => {
                        if ((globalThis.window as any)._wailsAndroidCallback) {
                            (globalThis.window as any)._wailsAndroidCallback(id, JSON.stringify({ ok: false, error: err.message }));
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
        const self = this;
        setTransport({
            call: async (objectID: number, method: number, _windowName: string, args: any) => {
                if (objectID === objectNames.Call) {
                    const methodId = args?.methodID ?? method;
                    const methodArgs = Array.isArray(args)
                        ? args
                        : (args && typeof args === 'object' && 'args' in args && Array.isArray(args.args)
                        ? args.args
                        : (args !== null && args !== undefined ? [args] : []));
                    return await self.handleCall(methodId, methodArgs);
                }

                if (objectID === objectNames.CancelCall) {
                    return;
                }

                throw new Error(`Unsupported Wails object ID: ${objectID}`);
            }
        });
    }

    public async handleCall(methodId: number, methodArgs: any[]): Promise<any> {
        if (this.latencyMs > 0) {
            await new Promise(resolve => setTimeout(resolve, this.latencyMs));
        }

        const callId = 'call-' + Math.random().toString(36).slice(2);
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
        } catch (err: any) {
            record.error = err;
            this.callHistory.push(record);
            throw err;
        }
    }

    /**
     * Dispatches a method ID to its registered handler.
     */
    private async dispatchCall(methodId: number, args: any[]): Promise<any> {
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
    public emit(eventName: string, data: any): void {
        const listeners = this.eventListeners.get(eventName);
        if (listeners) {
            for (const listener of [...listeners]) {
                try {
                    listener(data);
                } catch (err) {
                    console.error(`Error in event listener for "${eventName}":`, err);
                }
            }
        }
    }

    /**
     * Subscribes to a Wails event.
     */
    public on(eventName: string, callback: (data: any) => void): void {
        if (!this.eventListeners.has(eventName)) {
            this.eventListeners.set(eventName, []);
        }
        this.eventListeners.get(eventName)!.push(callback);
    }

    /**
     * Unsubscribes from a Wails event.
     */
    public off(eventName: string, callback?: (data: any) => void): void {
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
