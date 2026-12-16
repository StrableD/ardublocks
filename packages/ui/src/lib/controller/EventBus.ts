/**
 * @fileoverview Central event bus coordinating asynchronous communication between Block GUI controllers.
 */

import type { CodingLanguage } from '@ardublocks/extensions';
import type { WorkspaceState } from './types';

/**
 * Event types and their corresponding data payloads emitted by the EventBus.
 */
type Events = {
    initCompleted: undefined;
    workspaceChanged: undefined;
    workspaceLoaded: undefined;
    workspaceSaved: WorkspaceState;
    workspaceOpened: WorkspaceState | undefined;
    workspaceClosing: WorkspaceState | undefined;
    workspaceClosed: WorkspaceState | undefined;
    languageChanged: CodingLanguage;
    codeChanged: string;
    extensionLoaded: string;
    extensionUnloaded: string;
    extensionActivated: string;
    extensionDeactivated: string;
    serialDataReceived: string;
};

/**
 * A simple event bus for managing application-wide pub/sub communication.
 */
export class EventBus {
    private listeners = new Map<keyof Events, ((data: unknown) => unknown)[]>();

    /**
     * Registers a listener for a specific event.
     *
     * @param event - The event name to listen for.
     * @param listener - The callback function to execute when the event is emitted.
     */
    on<K extends keyof Events>(event: K, listener: (data: Events[K]) => void): () => void {
        const list = this.listeners.get(event) ?? [];

        list.push(listener as (data: unknown) => void);

        this.listeners.set(event, list);

        return () => {
            const current = this.listeners.get(event);
            if (current) {
                this.listeners.set(
                    event,
                    current.filter(cb => cb !== listener)
                );
            }
        };
    }

    /**
     * Emits an event with the specified data, triggering all registered listeners.
     *
     * @param event - The event name to emit.
     * @param data - The data payload to pass to the listeners.
     */
    emit<K extends keyof Events>(event: K, data: Events[K]) {
        this.listeners.get(event)?.forEach(cb => {
            cb(data);
        });
    }

    /**
     * Asynchronously emits an event, awaiting all listener callbacks.
     * @param event - The name of the event.
     * @param data - The payload to pass to the listeners.
     */
    async emitAsync<K extends keyof Events>(event: K, data: Events[K]) {
        const callbacks = this.listeners.get(event) ?? [];
        await Promise.all(callbacks.map(cb => cb(data)));
    }
}
