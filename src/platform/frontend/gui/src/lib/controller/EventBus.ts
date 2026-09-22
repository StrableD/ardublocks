import type { CodingLanguage } from "@/features";
import type { WorkspaceState } from "./types";

/**
 * Mapping of event names to their corresponding payload types.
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
 * A simple publish-subscribe event bus for managing application-wide events.
 */
export class EventBus {
	// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
	private listeners = new Map<keyof Events, Function[]>();

	/**
	 * Registers a listener for a specific event.
	 * @param event - The name of the event.
	 * @param listener - The callback function to execute when the event is emitted.
	 */
	on<K extends keyof Events>(event: K, listener: (data: Events[K]) => void) {
		const list = this.listeners.get(event) ?? [];

		list.push(listener);

		this.listeners.set(event, list);
	}

	/**
	 * Synchronously emits an event, calling all registered listeners.
	 * @param event - The name of the event.
	 * @param data - The payload to pass to the listeners.
	 */
	emit<K extends keyof Events>(event: K, data: Events[K]) {
		this.listeners.get(event)?.forEach((cb) => {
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
		await Promise.all(callbacks.map((cb) => cb(data)));
	}
}
