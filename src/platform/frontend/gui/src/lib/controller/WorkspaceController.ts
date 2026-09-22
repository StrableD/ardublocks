import { dialog, Events, inject, serialization, type WorkspaceSvg } from "blockly";
import type { EventBus } from "./EventBus";
import type { BlockGuiOptions, Callbacks, Theme, WorkspaceState } from "./types";
import { darkTheme, lightTheme } from "./theme";

/**
 * Controller responsible for managing the Blockly workspace's lifecycle,
 * injecting it into the DOM, and synchronizing its state with the EventBus.
 */
export class WorkspaceController {
    private _workspace?: WorkspaceSvg;
    private savedState?: WorkspaceState;

    /**
     * Creates a new WorkspaceController instance.
     * @param eventBus - The application event bus.
     * @param options - Additional options for configuring the Blockly workspace.
     */
    constructor(
        private eventBus: EventBus,
        private options?: BlockGuiOptions
    ) {
        this.eventBus.on("workspaceLoaded", ()=> {
            this.eventBus.emit("workspaceChanged", undefined)
        })
    }

    /**
     * Attaches and injects the Blockly workspace into the specified DOM element.
     * @param workspaceElement - The HTML element to contain the workspace.
     * @param activeTheme - The UI theme to apply ('light' or 'dark').
     * @param promptCallback - Optional callback for handling UI prompts.
     */
    async attach(workspaceElement: HTMLElement, activeTheme: Theme, promptCallback?: Callbacks['promptCallback']) {
        if (promptCallback) {
            dialog.setPrompt(promptCallback);
        }
        if (this._workspace) {
            await this.detach();
        }
        this._workspace = inject(workspaceElement, {
            toolbox: {
                kind: 'categoryToolbox',
                contents: []
            },
            renderer: 'zelos',
            theme: activeTheme === 'light' ? lightTheme : darkTheme,
            media: 'media/',
            sounds: true,
            ...this.options
        });

        this._workspace.addChangeListener((e: Events.Abstract) => {
            if (e.isUiEvent || e.type === Events.FINISHED_LOADING || this._workspace?.isDragging()) return;
            this.eventBus.emit('workspaceChanged', undefined);
        });
        this.eventBus.emit('workspaceOpened', this.savedState);
        if (this.savedState) {
            this.loadState(this.savedState);
        }
    }

    /**
     * Detaches and disposes the current Blockly workspace, saving its state.
     */
    async detach() {
        if (this._workspace) {
            try {
                this.savedState = this.getState()
                this.eventBus.emit("workspaceSaved", this.savedState)
            } catch {
                // Ignore
            }
            await this.eventBus.emitAsync('workspaceClosing', this.savedState);
            this._workspace.dispose()
            this._workspace = undefined
            this.eventBus.emit('workspaceClosed', this.savedState);
        }
    }

    /**
     * Retrieves the serialized state of the current workspace.
     * @returns The serialized workspace state.
     */
    getState() {
        return serialization.workspaces.save(this.workspace)
    }

    /**
     * Loads a serialized state into the current workspace.
     * @param state - The serialized workspace state to load.
     */
    loadState(state: WorkspaceState) {
        Events.disable()
        try {
            this.workspace.clear()
            serialization.workspaces.load(state, this.workspace, undefined)
        } finally {
            Events.enable()
        }
        this.eventBus.emit("workspaceLoaded", undefined)
    }

    /**
     * Private helper to access the raw Blockly Workspace instance.
     * Throws an error if the workspace hasn't been initialized yet.
     */
    private get workspace() {
        if (!this._workspace) {
            throw new Error('Workspace not initialized');
        }
        return this._workspace
    }

    /**
     * Gets the currently active Blockly WorkspaceSvg instance, or undefined if not attached.
     */
    get current() {

        return this._workspace;
    }
}