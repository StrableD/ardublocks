import type { CodingLanguage } from "@/features";
import type { WorkspaceState } from "./types";

type Events = {
	initCompleted: undefined;
	workspaceChanged: undefined;
	workspaceLoaded: undefined;
	workspaceSaved: WorkspaceState;
	workspaceOpened: WorkspaceState | undefined;
	workspaceClosed: WorkspaceState | undefined;
	languageChanged: CodingLanguage;
	codeChanged: string;
	extensionLoaded: string;
	extensionUnloaded: string;
	extensionActivated: string;
	extensionDeactivated: string;
	serialDataReceived: string;
};

export class EventBus {
	// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
	private listeners = new Map<keyof Events, Function[]>();

	on<K extends keyof Events>(event: K, listener: (data: Events[K]) => void) {
		const list = this.listeners.get(event) ?? [];

		list.push(listener);

		this.listeners.set(event, list);
	}

	emit<K extends keyof Events>(event: K, data: Events[K]) {
		this.listeners.get(event)?.forEach((cb) => {
			cb(data);
		});
	}
}
